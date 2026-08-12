# Security Policy

## Scope

Linde stores no portfolio data on the server. Cadastre spreadsheets are processed in
the browser and properties are persisted to IndexedDB on the user's own machine. Two
read-only routes forward cadastral references to the public Spanish Cadastre services.

The optional territorial environment is opt-in. `/api/official/search` receives a
gazette identifier, municipality names and a date window of at most 31 days. It does not
receive owner names, tax IDs, cadastral references, coordinates or parcel geometry.
Results and coverage are persisted only in the browser's IndexedDB.

`/api/planning/cyl/query` receives up to five WGS84 coordinates sampled from a parcel,
plus identifiers from a fixed layer allowlist. It receives no cadastral reference or
owner information and does not persist requests.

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
- `/api/official/search` validates source, municipalities and 31-day windows, limits
  response size and pages, uses upstream timeouts and contacts only the fixed official
  hosts for BOE, BOCYL and BOP León.
- `/api/planning/cyl/query` accepts only registered SiuCyL layers and contacts only the
  fixed IDECyL WMS URL. These fixed destinations are SSRF controls; do not replace them
  with user URLs.
- Rate limits and upstream caches are instance-local. Public deployments should retain
  platform-level abuse protection and should not add request logging containing
  municipalities or coordinates.
