export type SitePruneErrorCode =
  | "invalid_json"
  | "invalid_payload"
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

export function createErrorResponse(error: SitePruneRouteError, status = 400): Response {
  return Response.json(
    {
      ok: false,
      error
    } satisfies SitePruneErrorResponseBody,
    { status }
  );
}

export function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
