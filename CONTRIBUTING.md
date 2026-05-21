# Contributing

Thanks for helping improve SitePrune.

SitePrune is a lightweight content pruning analytics library. The project should stay focused on helping operators decide which pages to keep, improve, merge, noindex, link more, or delete.

## Local Setup

```sh
npm install
npm run build
npm run smoke
npm run size:client
```

Run the Next.js example:

```sh
cd examples/next-app
npm install
npm run dev
```

Build the example:

```sh
cd examples/next-app
npm run build
```

## Pull Request Checklist

- Keep public model changes small and intentional.
- Preserve existing exports unless there is a clear migration path.
- Add or update smoke tests for behavior changes.
- Run `npm run build`.
- Run `npm run smoke`.
- Run `npm run size:client` when touching browser tracker code.
- Run `cd examples/next-app && npm run build` when touching example code.
- Update `README.md`, `docs/`, or `ROADMAP.md` when behavior changes.

## Design Guardrails

- Do not compete with Umami or GA4 as a general analytics dashboard.
- Do not add cookies, persistent user identifiers, IP storage, or fingerprinting.
- Do not make AI required for the core workflow.
- Do not let DB-specific code leak into tracker, importer, or analysis modules.
- Prefer adapters and importers over changing stable public models.
- Keep the browser tracker lightweight. The current target is under 10KB gzip.

## Project Structure

- `src/client.ts`: browser tracker.
- `src/next.ts`: route handler helper.
- `src/analysis.ts`: scoring and recommendations.
- `src/importers/`: crawler and CSV importers.
- `src/adapters/`: persistence adapters.
- `schema/`: SQL setup files.
- `examples/next-app`: runnable Next.js example.
- `docs/`: setup docs.

## Release Notes

Update `CHANGELOG.md` for user-visible changes.
