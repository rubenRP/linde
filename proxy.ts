import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";

import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

const TILE_HOSTS = [
  "https://*.tile.openstreetmap.org",
  "https://ovc.catastro.meh.es",
  "https://idecyl.jcyl.es",
].join(" ");

function contentSecurityPolicy(nonce: string) {
  const isDevelopment = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",
    // With 'strict-dynamic', host allowlists are ignored: every Next.js script
    // must carry this nonce. That only works on dynamically rendered pages.
    // 'wasm-unsafe-eval' is required for @react-pdf/renderer (Yoga WASM).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${
      isDevelopment ? " 'unsafe-eval'" : ""
    }`,
    // Leaflet and our own CSS inject inline styles; keep styles permissive.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${TILE_HOSTS}`,
    "font-src 'self'",
    // data: lets react-pdf fetch its embedded WASM module.
    `connect-src 'self' data:${isDevelopment ? " ws: http://localhost:*" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy(nonce);

  // next-intl accepts a mutable NextRequest. Adding the headers before locale
  // routing ensures rewrites still forward the nonce to Next.js rendering.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", policy);

  const response = handleI18nRouting(request);
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next|_vercel|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
