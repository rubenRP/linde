# Security Policy

## Scope

Linde stores no data on the server. Cadastre spreadsheets are processed in the browser
and properties are persisted to IndexedDB on the user's own machine. The server exposes
only two read-only routes that forward cadastral references to the public Spanish
Cadastre services.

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
