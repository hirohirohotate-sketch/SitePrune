# Security Policy

## Reporting a Vulnerability

Please report security issues privately before opening a public issue.

For now, contact the maintainer through the repository owner profile or a private GitHub security advisory when enabled.

Include:

- affected version or commit
- reproduction steps
- impact
- suggested fix, if known

## Privacy Boundaries

SitePrune is designed to be cookie-less and privacy-preserving.

The core project should not:

- store IP addresses
- use browser fingerprinting
- create persistent user identifiers
- collect personal information by default
- require cookies

The browser session id uses `sessionStorage` and is intended only for short-lived session-level event grouping.

## Server-Side Keys

Never expose database credentials or Supabase service role keys to the browser.

Use service role keys only in server routes such as:

```txt
app/api/site-prune/route.ts
```

Do not use `NEXT_PUBLIC_` for secrets.

## Dependencies

Run:

```sh
npm audit
cd examples/next-app && npm audit --audit-level=moderate
```

The example app may use targeted `overrides` for framework transitive dependency warnings. Avoid `npm audit fix --force` unless you have reviewed the resulting framework version changes.
