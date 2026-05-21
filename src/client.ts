import { normalizeEvent } from "./events.js";
import { EventQueue } from "./queue.js";
import { type JsonObject, type SitePruneEvent, type TrackerOptions, type TrackEventInput } from "./types.js";

export interface SitePruneTracker {
  track(input: Omit<TrackEventInput, "path" | "sessionId"> & { path?: string }): void;
  trackPageView(path?: string): void;
  trackCTA(name: string, metadata?: JsonObject): void;
  trackEvent(name: string, metadata?: JsonObject): void;
  flush(): Promise<void>;
  destroy(): void;
}

export function createTracker(options: TrackerOptions = {}): SitePruneTracker {
  const endpoint = options.endpoint ?? "/api/site-prune";
  const batchSize = options.batchSize ?? 10;
  const maxQueueSize = options.maxQueueSize ?? 100;
  const maxRetries = options.maxRetries ?? 3;
  const dropPolicy = options.dropPolicy ?? "drop_oldest";
  const flushIntervalMs = options.flushIntervalMs ?? 5000;
  const activeTimeIntervalMs = options.activeTimeIntervalMs ?? 10000;
  const getPath = options.path ?? defaultPath;
  const queue = new EventQueue<SitePruneEvent>({
    maxSize: maxQueueSize,
    maxRetries,
    dropPolicy
  });
  const sessionId = getSessionId();
  const cleanup: Array<() => void> = [];
  let flushing = false;
  let flushTimer: ReturnType<typeof setInterval> | null = null;
  let activeTimer: ReturnType<typeof setInterval> | null = null;
  let lastActiveAt = Date.now();
  let maxScrollDepth = 0;
  let lastTrackedPath = "";

  function track(input: Omit<TrackEventInput, "path" | "sessionId"> & { path?: string }): void {
    queue.enqueue(
      normalizeEvent({
        ...input,
        path: input.path ?? getPath(),
        sessionId
      })
    );

    if (queue.length >= batchSize) void flush();
  }

  function trackPageView(path?: string): void {
    const nextPath = path ?? getPath();
    lastTrackedPath = nextPath;
    track({
      eventType: "page_view",
      path: nextPath,
      metadata: {
        referrerType: getReferrerType()
      }
    });
  }

  function trackCTA(name: string, metadata: JsonObject = {}): void {
    track({
      eventType: "cta_click",
      metadata: { ...metadata, name }
    });
  }

  function trackEvent(name: string, metadata: JsonObject = {}): void {
    track({
      eventType: "custom_event",
      metadata: { ...metadata, name }
    });
  }

  async function flush(): Promise<void> {
    if (flushing || queue.length === 0) return;
    flushing = true;
    const batch = queue.take(batchSize);

    await send(
      endpoint,
      batch.map((item) => item.value)
    ).catch(() => {
      queue.requeueFailed(batch);
    }).finally(() => {
      flushing = false;
    });
  }

  function destroy(): void {
    emitActiveTime();
    emitScrollDepth();
    if (flushTimer) clearInterval(flushTimer);
    if (activeTimer) clearInterval(activeTimer);
    for (const remove of cleanup) remove();
    flushTimer = null;
    activeTimer = null;
  }

  function emitActiveTime(): void {
    if (typeof window === "undefined") return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    const now = Date.now();
    const seconds = Math.floor((now - lastActiveAt) / 1000);
    lastActiveAt = now;
    if (seconds <= 0) return;
    track({ eventType: "active_time", value: seconds });
  }

  function emitScrollDepth(): void {
    if (maxScrollDepth <= 0) return;
    track({ eventType: "scroll_depth", value: maxScrollDepth });
    maxScrollDepth = 0;
  }

  function handleVisibilityChange(): void {
    if (document.visibilityState === "hidden") {
      emitActiveTime();
      emitScrollDepth();
      return;
    }

    lastActiveAt = Date.now();
  }

  function handlePageHide(): void {
    emitActiveTime();
    emitScrollDepth();
    trackEvent("page_exit", { isExit: true });
    void flush();
  }

  function handleClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const cta = target.closest<HTMLElement>("[data-site-prune-cta]");
    if (cta) {
      trackCTA(cta.dataset.sitePruneCta ?? "cta", {
        text: readElementText(cta)
      });
    }

    const link = target.closest<HTMLAnchorElement>("a[href]");
    if (!link) return;

    const url = safeUrl(link.href);
    if (!url) return;

    track({
      eventType: url.origin === window.location.origin ? "internal_click" : "outbound_click",
      metadata: {
        href: url.href,
        text: readElementText(link)
      }
    });
  }

  function updateScrollDepth(): void {
    const root = document.documentElement;
    const scrollTop = window.scrollY || root.scrollTop;
    const pageHeight = Math.max(root.scrollHeight, window.innerHeight, 1);
    maxScrollDepth = Math.max(maxScrollDepth, Math.min(1, (scrollTop + window.innerHeight) / pageHeight));
  }

  function handleRouteChange(): void {
    window.setTimeout(() => {
      const nextPath = getPath();
      if (nextPath === lastTrackedPath) return;

      emitActiveTime();
      emitScrollDepth();
      lastActiveAt = Date.now();
      maxScrollDepth = 0;
      updateScrollDepth();
      trackPageView(nextPath);
    }, 0);
  }

  function watchRouteChanges(): () => void {
    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function pushState(...args) {
      const result = originalPushState.apply(this, args);
      handleRouteChange();
      return result;
    };

    window.history.replaceState = function replaceState(...args) {
      const result = originalReplaceState.apply(this, args);
      handleRouteChange();
      return result;
    };

    window.addEventListener("popstate", handleRouteChange);

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener("popstate", handleRouteChange);
    };
  }

  if (typeof window !== "undefined") {
    flushTimer = setInterval(() => void flush(), flushIntervalMs);
    lastTrackedPath = getPath();

    if (options.autoPageView ?? true) {
      trackPageView();
    }

    if (options.autoActiveTime ?? true) {
      activeTimer = setInterval(emitActiveTime, activeTimeIntervalMs);
      document.addEventListener("visibilitychange", handleVisibilityChange);
      cleanup.push(() => document.removeEventListener("visibilitychange", handleVisibilityChange));
    }

    if (options.autoScrollDepth ?? true) {
      updateScrollDepth();
      window.addEventListener("scroll", updateScrollDepth, { passive: true });
      cleanup.push(() => window.removeEventListener("scroll", updateScrollDepth));
    }

    if (options.autoClicks ?? true) {
      document.addEventListener("click", handleClick, true);
      cleanup.push(() => document.removeEventListener("click", handleClick, true));
    }

    if (options.autoRouteChanges ?? true) {
      cleanup.push(watchRouteChanges());
    }

    window.addEventListener("pagehide", handlePageHide);
    cleanup.push(() => window.removeEventListener("pagehide", handlePageHide));
  }

  return {
    track,
    trackPageView,
    trackCTA,
    trackEvent,
    flush,
    destroy
  };
}

function readElementText(element: Element): string {
  return (element.textContent ?? "").trim().slice(0, 120);
}

function safeUrl(value: string): URL | null {
  try {
    return new URL(value, window.location.href);
  } catch {
    return null;
  }
}

function getReferrerType(): "internal" | "external" | "direct" {
  if (typeof document === "undefined" || !document.referrer) return "direct";
  try {
    return new URL(document.referrer).origin === window.location.origin ? "internal" : "external";
  } catch {
    return "external";
  }
}

async function send(endpoint: string, events: SitePruneEvent[]): Promise<void> {
  const body = JSON.stringify({ events });

  if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon(endpoint, blob)) return;
  }

  await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true
  });
}

function defaultPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname;
}

function getSessionId(): string | null {
  if (typeof sessionStorage === "undefined" || typeof crypto === "undefined") return null;
  const key = "site-prune.session-id";
  const current = sessionStorage.getItem(key);
  if (current) return current;
  const next = crypto.randomUUID();
  sessionStorage.setItem(key, next);
  return next;
}
