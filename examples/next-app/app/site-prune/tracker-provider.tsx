"use client";

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { createTracker, type SitePruneTracker } from "site-prune";

const SitePruneContext = createContext<SitePruneTracker | null>(null);

export function SitePruneTrackerProvider({ children }: { children: ReactNode }) {
  const trackerRef = useRef<SitePruneTracker | null>(null);

  if (!trackerRef.current && typeof window !== "undefined") {
    trackerRef.current = createTracker({
      endpoint: "/api/site-prune"
    });
  }

  useEffect(() => {
    const tracker = trackerRef.current;
    return () => tracker?.destroy();
  }, []);

  const value = useMemo(() => trackerRef.current, []);

  return <SitePruneContext.Provider value={value}>{children}</SitePruneContext.Provider>;
}

export function useSitePrune() {
  const tracker = useContext(SitePruneContext);

  return {
    trackCTA(name: string, metadata?: Record<string, string | number | boolean | null>) {
      tracker?.trackCTA(name, metadata);
    },
    trackEvent(name: string, metadata?: Record<string, string | number | boolean | null>) {
      tracker?.trackEvent(name, metadata);
    }
  };
}
