<img alt="Linde" height="88" src="public/icon-192.png" width="88" />

# Linde

Your Spanish Catastro properties, placed on a map and grouped by owner.

Linde reads the "listado de inmuebles" Excel files issued by the Spanish Cadastre
(Sede Electrónica del Catastro), locates every cadastral reference on a map, draws the
official parcel boundary and shows its measurements and assessed values. Each import is
tagged with an owner, so properties belonging to different family members stay
distinguishable. The filtered selection can be exported as a typeset PDF report,
grouped by owner and with per-owner subtotals.

The interface is available in Spanish and English. Spanish is the default; imported
owner names, addresses and Cadastre use labels remain exactly as supplied.

- Spanish: `/`, `/map`
- English: `/en`, `/en/map`

## Privacy

This is the starting point of the design: **personal data never leaves the browser.**

- Spreadsheets are parsed client-side with SheetJS. The file is never uploaded.
- The PDF report is generated in the browser too, so property listings are never sent
  anywhere to be typeset.
- Properties are stored in IndexedDB, on the user's own machine.
- There is no database, no accounts and no analytics. The only cookie stores the
  selected interface language.
- Locating and drawing a property sends only its **cadastral reference** to two API
  routes, which forward it to the public Cadastre services. References are not logged
  or linked to any person.
- The optional **official environment** check sends municipality names and a date range
  to Linde's BOE proxy. It never sends owner names, tax IDs, cadastral references,
  coordinates, or parcel geometry. Results stay in memory for the current session.
- The repository contains no real export. Tests generate a synthetic workbook using the
  placeholder Spanish tax ID `00000000T`.

## Cadastre services used

| Purpose | Service |
| --- | --- |
| Parcel coordinates | `OVCCoordenadas / Consulta_CPMRC` |
| Official parcel boundary | INSPIRE WFS `wfsCP.aspx` (stored query `GetParcel`) |
| Cadastral map overlay | INSPIRE WMS `spadgcwms.aspx` |

Both API routes validate the cadastral reference against a regular expression before
building the upstream request, so the deployment cannot be used as a generic proxy, and
they apply a per-IP request limit.

## Official environment (opt-in)

From the map, users can explicitly check the latest 30 days of the official Spanish
gazette (BOE) for publications that mention their property municipalities and terms
related to expropriation, planning, public occupation, disposal, or boundaries. Matches
link back to the official publication. Selected regions also expose a direct link to
their official planning viewer.

This is an informational signal, not legal advice or a market valuation. A municipality
match does not prove that a specific parcel is legally affected. Spain has no single
national planning WFS, so the MVP uses BOE publications and a small curated list of
regional official viewers.

## Development

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (node:test)
npm run lint
npm run build
npm run preview:pdf       # Spanish PDF preview in /tmp
npm run preview:pdf -- en # English PDF preview in /tmp
```

Requires Node.js 22.6 or newer (tests rely on `--experimental-strip-types`).

> `xlsx` is installed from the official SheetJS CDN. The version published on npm
> (0.18.5) is abandoned and carries two security advisories; 0.20.3 from the CDN fixes
> both. This means `npm ci` needs network access to `cdn.sheetjs.com`.

To try the app with real data, drop your own spreadsheet into `fixtures/` (that folder
and any `.xlsx` file are excluded from git) and import it from the UI.

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository. The framework is
   detected automatically; the build commands need no changes.
3. No environment variables are required. Optionally set `NEXT_PUBLIC_SITE_URL` to the
   final URL so the Open Graph tags resolve against the right domain.
4. Deploy.

Security headers (HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
`Permissions-Policy`, `X-Frame-Options`) are defined in [`next.config.ts`](next.config.ts).
The nonce-based Content Security Policy is set in [`proxy.ts`](proxy.ts). Pages render
dynamically so Next.js can stamp that nonce onto its scripts; without that, production
CSP would block the app.

## Architecture

```
app/
  [locale]/page.tsx           localized landing page
  [locale]/map/page.tsx       localized application
  api/catastro/coords/        coordinate proxy
  api/catastro/parcel/        parcel geometry proxy
components/                   map, detail panel, importer, filters
i18n/                         locale routing, request config and navigation
messages/                     Spanish and English message catalogs
lib/catastro/                 spreadsheet and GML parsing, coordinate conversion
lib/pdf/                      the exported PDF report
lib/store.ts                  IndexedDB persistence
scripts/preview-report.tsx    renders the PDF report with synthetic data
tests/                        tests backed by synthetic data
```

Spreadsheets are parsed into `Property` records, geocoded in batches through
`Consulta_CPMRC`, then enriched on demand with parcel geometry from the INSPIRE WFS
service. Coordinates arrive in ETRS89 UTM (EPSG:25830 and neighbouring zones) and are
reprojected to WGS84 with proj4 before being handed to Leaflet. Parcel area, perimeter
and individual edge lengths are computed on the projected coordinates, where distances
are metric, rather than on latitude and longitude.

## Credits

Base map © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
Cadastral data and cartography © [Dirección General del Catastro](https://www.catastro.hacienda.gob.es/).

## License

[MIT](LICENSE)
