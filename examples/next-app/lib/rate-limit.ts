const hits = new Map<string, { count: number; resetAt: number }>();

export function exampleRateLimit(request: Request) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 120;
  const key = getClientKey(request);
  const current = hits.get(key);

  if (!current || current.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const };
  }

  current.count += 1;

  if (current.count <= maxRequests) {
    return { ok: true as const };
  }

  return {
    ok: false as const,
    retryAfter: Math.ceil((current.resetAt - now) / 1000),
    message: "Too many SitePrune requests from this demo client."
  };
}

function getClientKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local-demo"
  );
}
