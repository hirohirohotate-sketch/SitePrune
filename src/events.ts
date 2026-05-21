import {
  eventTypes,
  SITE_PRUNE_EVENT_SCHEMA_VERSION,
  type JsonObject,
  type SitePruneEvent,
  type SitePruneEventType,
  type TrackEventInput
} from "./types.js";
import { normalizePath } from "./path.js";

const eventTypeSet = new Set<string>(eventTypes);

export function isSitePruneEventType(value: unknown): value is SitePruneEventType {
  return typeof value === "string" && eventTypeSet.has(value);
}

export function normalizeEvent(input: TrackEventInput): SitePruneEvent {
  if (!isSitePruneEventType(input.eventType)) {
    throw new Error(`Unsupported SitePrune event type: ${String(input.eventType)}`);
  }

  return {
    schemaVersion: SITE_PRUNE_EVENT_SCHEMA_VERSION,
    path: normalizePath(input.path),
    eventType: input.eventType,
    value: Number.isFinite(input.value) ? Number(input.value) : null,
    metadata: sanitizeMetadata(input.metadata),
    sessionId: input.sessionId ?? null,
    occurredAt: normalizeDate(input.occurredAt)
  };
}

export function normalizeEventBatch(input: TrackEventInput | TrackEventInput[]): SitePruneEvent[] {
  const rows = Array.isArray(input) ? input : [input];
  return rows.map(normalizeEvent);
}

function normalizeDate(value: Date | string | undefined): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.valueOf())) return parsed.toISOString();
  }
  return new Date().toISOString();
}

function sanitizeMetadata(value: JsonObject | undefined): JsonObject {
  if (!value) return {};
  return JSON.parse(JSON.stringify(value)) as JsonObject;
}
