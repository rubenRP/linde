import { NextRequest, NextResponse } from "next/server";

/**
 * Keeps a public deployment from being turned into a free Catastro proxy.
 * The window lives in instance memory, so it throttles bursts rather than
 * enforcing a global quota across serverless instances.
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 90;
const MAX_TRACKED_CLIENTS = 5_000;

const hits = new Map<string, number[]>();

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

export function rateLimit(request: NextRequest): NextResponse | null {
  const now = Date.now();
  const key = clientKey(request);
  const recent = (hits.get(key) ?? []).filter(
    (timestamp) => now - timestamp < WINDOW_MS,
  );

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    return NextResponse.json(
      { error: "Demasiadas consultas seguidas. Inténtalo en un minuto." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(WINDOW_MS / 1000)) },
      },
    );
  }

  recent.push(now);
  hits.set(key, recent);

  if (hits.size > MAX_TRACKED_CLIENTS) {
    for (const [trackedKey, timestamps] of hits) {
      if (timestamps.every((timestamp) => now - timestamp >= WINDOW_MS)) {
        hits.delete(trackedKey);
      }
    }
  }

  return null;
}
