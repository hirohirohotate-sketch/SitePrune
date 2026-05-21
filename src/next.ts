import { createErrorResponse, toErrorMessage, type SitePruneRouteError } from "./errors.js";
import { normalizeEventBatch } from "./events.js";
import { type SitePruneEvent, type SitePruneModelAdapter, type TrackEventInput } from "./types.js";
export { createErrorResponse, type SitePruneErrorCode, type SitePruneRouteError } from "./errors.js";
export { isBotRequest, isBotUserAgent } from "./bot.js";

export interface SitePruneHandlerOptions {
  adapter: Pick<SitePruneModelAdapter, "insertEvents">;
  isBot?: (request: Request) => boolean;
  rateLimit?: (request: Request) => Promise<SitePruneRateLimitResult> | SitePruneRateLimitResult;
  maxEventsPerRequest?: number;
}

export type SitePruneRateLimitResult =
  | { ok: true }
  | {
      ok: false;
      retryAfter?: number;
      message?: string;
    };

export function createSitePruneRouteHandler(options: SitePruneHandlerOptions) {
  const maxEventsPerRequest = options.maxEventsPerRequest ?? 50;

  return async function POST(request: Request): Promise<Response> {
    if (options.isBot?.(request)) {
      return Response.json({ ok: true, skipped: "bot" });
    }

    const rateLimit = await checkRateLimit(options, request);
    if (!rateLimit.ok) {
      const headers = new Headers();
      if (typeof rateLimit.retryAfter === "number") {
        headers.set("Retry-After", String(Math.max(0, Math.ceil(rateLimit.retryAfter))));
      }

      return createErrorResponse(
        {
          code: "rate_limited",
          message: rateLimit.message ?? "Too many SitePrune requests."
        },
        429,
        headers
      );
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return createErrorResponse(
        {
          code: "invalid_json",
          message: "Request body must be valid JSON."
        },
        400
      );
    }

    const input = getEventInput(payload);
    if (!input) {
      return createErrorResponse(
        {
          code: "invalid_payload",
          message: "Request body must be an event array or an object with an events array.",
          field: "events"
        },
        400
      );
    }

    if (input.length > maxEventsPerRequest) {
      return createErrorResponse(
        {
          code: "too_many_events",
          message: `Too many events in one request. Maximum is ${maxEventsPerRequest}.`,
          field: "events"
        },
        413
      );
    }

    let events: SitePruneEvent[];
    try {
      events = normalizeEventBatch(input);
    } catch (error) {
      return createErrorResponse(toInvalidEventError(error, input), 400);
    }

    try {
      await options.adapter.insertEvents(events);
    } catch {
      return createErrorResponse(
        {
          code: "storage_error",
          message: "Failed to store SitePrune events."
        },
        500
      );
    }

    return Response.json({ ok: true, accepted: events.length });
  };
}

async function checkRateLimit(options: SitePruneHandlerOptions, request: Request): Promise<SitePruneRateLimitResult> {
  if (!options.rateLimit) return { ok: true };

  try {
    return await options.rateLimit(request);
  } catch {
    return { ok: true };
  }
}

function getEventInput(payload: unknown): TrackEventInput[] | null {
  if (Array.isArray(payload)) return payload as TrackEventInput[];
  if (isObject(payload) && Array.isArray(payload.events)) return payload.events as TrackEventInput[];
  return null;
}

function isObject(value: unknown): value is { [key: string]: unknown } {
  return typeof value === "object" && value !== null;
}

function toInvalidEventError(error: unknown, input: TrackEventInput[]): SitePruneRouteError {
  return {
    code: "invalid_event",
    message: toErrorMessage(error),
    field: findInvalidEventField(input)
  };
}

function findInvalidEventField(input: TrackEventInput[]): string | undefined {
  const index = input.findIndex((event) => !isObject(event) || typeof event.eventType !== "string");
  return index >= 0 ? `events[${index}].eventType` : undefined;
}
