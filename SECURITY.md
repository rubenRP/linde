# Security Policy

## Scope

Linde stores no portfolio data on the server. Cadastre spreadsheets are processed in
the browser and properties are persisted to IndexedDB on the user's own machine. Two
read-only routes forward cadastral references to the public Spanish Cadastre services.

The optional official-environment route is opt-in. It receives municipality names and
a date range, then filters public BOE summaries. It does not receive owner names, tax
IDs, cadastral references, coordinates, or parcel geometry. BOE summaries may be cached
briefly in instance memory; requests and matches are not persisted.

## Reporting a vulnerability

Open a private report through the repository's **Security → Report a vulnerability**
tab. Please do not include real cadastral data or Spanish tax IDs in the report.

## Notes for self-hosting

- Never commit your own Cadastre exports. `*.xlsx`, `*.xls` and `fixtures/` are excluded
  in `.gitignore` for exactly this reason.
- The application needs no secret environment variables. If your deployment asks for
  any, something is misconfigured.
- If you publish an open instance, keep in mind that `/api/catastro/*` queries
  third-party services. The routes apply a per-IP request limit, but that limit lives in
  instance memory, so on serverless platforms it throttles bursts rather than enforcing
  a global quota. Add your provider's protections as well (Vercel Firewall, for
  example).
- `/api/boe/entorno` validates municipality and date limits, applies the same burst
  rate limit, and contacts only the fixed BOE Open Data endpoint. Keep those limits in
  place to prevent bulk harvesting through a public deployment.
