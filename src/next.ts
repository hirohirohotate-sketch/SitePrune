import { normalizeEventBatch } from "./events.js";
import { type SitePruneEvent, type SitePruneModelAdapter, type TrackEventInput } from "./types.js";
export { isBotRequest, isBotUserAgent } from "./bot.js";

export interface SitePruneHandlerOptions {
  adapter: Pick<SitePruneModelAdapter, "insertEvents">;
  isBot?: (request: Request) => boolean;
  maxEventsPerRequest?: number;
}

export function createSitePruneRouteHandler(options: SitePruneHandlerOptions) {
  const maxEventsPerRequest = options.maxEventsPerRequest ?? 50;

  return async function POST(request: Request): Promise<Response> {
    if (options.isBot?.(request)) {
      return Response.json({ ok: true, skipped: "bot" });
    }

    const payload = (await request.json()) as { events?: TrackEventInput[] } | TrackEventInput[];
    const input = Array.isArray(payload) ? payload : payload.events ?? [];

    if (input.length > maxEventsPerRequest) {
      return Response.json({ ok: false, error: "too_many_events" }, { status: 413 });
    }

    const events: SitePruneEvent[] = normalizeEventBatch(input);
    await options.adapter.insertEvents(events);
    return Response.json({ ok: true, accepted: events.length });
  };
}
