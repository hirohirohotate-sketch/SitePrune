export type SitePruneErrorCode =
  | "invalid_json"
  | "invalid_payload"
  | "rate_limited"
  | "too_many_events"
  | "invalid_event"
  | "storage_error";

export interface SitePruneRouteError {
  code: SitePruneErrorCode;
  message: string;
  field?: string;
}

export interface SitePruneErrorResponseBody {
  ok: false;
  error: SitePruneRouteError;
}

export function createErrorResponse(error: SitePruneRouteError, status = 400, headers?: HeadersInit): Response {
  return Response.json(
    {
      ok: false,
      error
    } satisfies SitePruneErrorResponseBody,
    { status, headers }
  );
}

export function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
