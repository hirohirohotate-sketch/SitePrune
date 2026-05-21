export function normalizePath(input: string | null | undefined): string {
  if (!input) return "/";

  try {
    const url = new URL(input);
    return normalizePathname(url.pathname);
  } catch {
    return normalizePathname(input);
  }
}

function normalizePathname(path: string): string {
  const withoutHash = path.split("#", 1)[0] ?? "/";
  const withoutQuery = withoutHash.split("?", 1)[0] ?? "/";
  const withLeadingSlash = withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) return collapsed.slice(0, -1);
  return collapsed || "/";
}
