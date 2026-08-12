import { NextRequest, NextResponse } from "next/server";

import {
  enumerateBoeDates,
  extractOfficialEvents,
} from "@/lib/boe/events";
import { normalizePlaceName } from "@/lib/catastro/location";
import { rateLimit } from "@/lib/rateLimit";
import type { OfficialEvent } from "@/lib/types";

const BOE_SUMMARY_URL = "https://www.boe.es/datosabiertos/api/boe/sumario";
const MAX_MUNICIPALITIES = 20;
const MAX_DAYS = 30;
const CACHE_TTL_MS = 15 * 60_000;
const summaries = new Map<string, { payload: unknown; expiresAt: number }>();

export const dynamic = "force-dynamic";

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{8}$/.test(value)) return false;
  const iso = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T00:00:00Z`;
  return !Number.isNaN(Date.parse(iso));
}

async function fetchSummary(date: string): Promise<unknown | null> {
  const cached = summaries.get(date);
  if (cached && cached.expiresAt > Date.now()) return cached.payload;

  const response = await fetch(`${BOE_SUMMARY_URL}/${date}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`BOE respondió con HTTP ${response.status}.`);
  }
  const payload: unknown = await response.json();
  summaries.set(date, { payload, expiresAt: Date.now() + CACHE_TTL_MS });
  return payload;
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  }

  const { municipalities, from, to } = body as Record<string, unknown>;
  if (
    !Array.isArray(municipalities) ||
    municipalities.length === 0 ||
    municipalities.length > MAX_MUNICIPALITIES ||
    !municipalities.every(
      (value) =>
        typeof value === "string" &&
        value.trim().length >= 2 &&
        value.trim().length <= 80,
    )
  ) {
    return NextResponse.json(
      { error: `Indica entre 1 y ${MAX_MUNICIPALITIES} municipios válidos.` },
      { status: 400 },
    );
  }
  if (!validDate(from) || !validDate(to) || from > to) {
    return NextResponse.json(
      { error: "El rango de fechas no es válido." },
      { status: 400 },
    );
  }

  const dates = enumerateBoeDates(from, to);
  if (dates.length > MAX_DAYS) {
    return NextResponse.json(
      { error: `El rango máximo es de ${MAX_DAYS} días.` },
      { status: 400 },
    );
  }
  const uniqueMunicipalities = [
    ...new Map(
      (municipalities as string[]).map((value) => [
        normalizePlaceName(value),
        value.trim(),
      ]),
    ).values(),
  ];

  try {
    const events: OfficialEvent[] = [];
    for (let index = 0; index < dates.length; index += 5) {
      const batchDates = dates.slice(index, index + 5);
      const payloads = await Promise.all(batchDates.map(fetchSummary));
      payloads.forEach((payload, payloadIndex) => {
        if (payload) {
          events.push(
            ...extractOfficialEvents(
              payload,
              batchDates[payloadIndex],
              uniqueMunicipalities,
            ),
          );
        }
      });
    }
    return NextResponse.json({
      events: events.sort((a, b) => b.date.localeCompare(a.date)),
      municipalities: uniqueMunicipalities,
      source: "BOE",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo consultar el BOE.",
      },
      { status: 502 },
    );
  }
}
