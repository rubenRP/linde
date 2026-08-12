import { NextRequest, NextResponse } from "next/server";

import { normalizePlaceName } from "@/lib/catastro/location";
import { parseBocylResponse } from "@/lib/official/bocyl";
import { parseBoeSummary } from "@/lib/official/boe";
import {
  bopLeonIssueUrl,
  parseBopLeonHtml,
} from "@/lib/official/bopLeon";
import { dedupeOfficialEvents, enumerateDates } from "@/lib/official/core";
import { rateLimit } from "@/lib/rateLimit";
import type {
  OfficialEvent,
  OfficialSourceId,
} from "@/lib/types";

const MAX_DAYS = 31;
const MAX_MUNICIPALITIES = 20;
const MAX_RESPONSE_BYTES = 2_000_000;
const SOURCE_IDS = new Set<OfficialSourceId>(["boe", "bocyl", "bop-leon"]);

export const dynamic = "force-dynamic";

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{8}$/.test(value)) return false;
  const parsed = new Date(
    `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T00:00:00Z`,
  );
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10).replaceAll("-", "") === value
  );
}

async function readLimited(response: Response): Promise<string> {
  const length = Number(response.headers.get("content-length") ?? "0");
  if (length > MAX_RESPONSE_BYTES) throw new Error("Respuesta oficial demasiado grande.");
  const text = await response.text();
  if (new TextEncoder().encode(text).byteLength > MAX_RESPONSE_BYTES) {
    throw new Error("Respuesta oficial demasiado grande.");
  }
  return text;
}

async function searchBoe(
  dates: string[],
  municipalities: string[],
): Promise<OfficialEvent[]> {
  const events: OfficialEvent[] = [];
  for (let index = 0; index < dates.length; index += 4) {
    const batch = dates.slice(index, index + 4);
    const responses = await Promise.all(
      batch.map((date) =>
        fetch(`https://www.boe.es/datosabiertos/api/boe/sumario/${date}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(12_000),
        }),
      ),
    );
    for (const [responseIndex, response] of responses.entries()) {
      if (response.status === 404) continue;
      if (!response.ok) throw new Error(`BOE respondió con HTTP ${response.status}.`);
      events.push(
        ...parseBoeSummary(
          JSON.parse(await readLimited(response)) as unknown,
          batch[responseIndex],
          municipalities,
        ),
      );
    }
  }
  return events;
}

async function searchBocyl(
  from: string,
  to: string,
  municipalities: string[],
): Promise<OfficialEvent[]> {
  const endpoint =
    "https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/bocyl/records";
  const iso = (value: string) =>
    `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
  const events: OfficialEvent[] = [];
  for (let offset = 0; offset < 2_000; offset += 100) {
    const params = new URLSearchParams({
      where: `fecha_publicacion >= date'${iso(from)}' AND fecha_publicacion <= date'${iso(to)}'`,
      limit: "100",
      offset: String(offset),
      order_by: "fecha_publicacion DESC",
    });
    const response = await fetch(`${endpoint}?${params}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      throw new Error(`BOCYL respondió con HTTP ${response.status}.`);
    }
    const payload = JSON.parse(await readLimited(response)) as {
      results?: unknown[];
      total_count?: number;
    };
    events.push(...parseBocylResponse(payload, municipalities));
    if (!payload.results || payload.results.length < 100) break;
  }
  return events;
}

async function searchBopLeon(
  dates: string[],
  municipalities: string[],
): Promise<OfficialEvent[]> {
  const events: OfficialEvent[] = [];
  const supportedDates = dates.filter((date) => date >= "20250217");
  for (let index = 0; index < supportedDates.length; index += 3) {
    const batch = supportedDates.slice(index, index + 3);
    const responses = await Promise.all(
      batch.map((date) =>
        fetch(bopLeonIssueUrl(date), {
          headers: { Accept: "text/html" },
          signal: AbortSignal.timeout(12_000),
        }),
      ),
    );
    for (const [responseIndex, response] of responses.entries()) {
      if (response.status === 404) continue;
      if (!response.ok) {
        throw new Error(`BOP León respondió con HTTP ${response.status}.`);
      }
      events.push(
        ...parseBopLeonHtml(
          await readLimited(response),
          batch[responseIndex],
          municipalities,
        ),
      );
    }
  }
  return events;
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request);
  if (limited) return limited;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }
  const { source, municipalities, from, to } = body;
  if (typeof source !== "string" || !SOURCE_IDS.has(source as OfficialSourceId)) {
    return NextResponse.json({ error: "Fuente oficial no válida." }, { status: 400 });
  }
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
  if (!isValidDate(from) || !isValidDate(to) || from > to) {
    return NextResponse.json({ error: "Rango de fechas no válido." }, { status: 400 });
  }
  const dates = enumerateDates(from, to);
  if (dates.length > MAX_DAYS) {
    return NextResponse.json(
      { error: `Cada tramo puede contener como máximo ${MAX_DAYS} días.` },
      { status: 400 },
    );
  }
  const places = [
    ...new Map(
      (municipalities as string[]).map((value) => [
        normalizePlaceName(value),
        value.trim(),
      ]),
    ).values(),
  ];

  try {
    let events: OfficialEvent[];
    if (source === "boe") events = await searchBoe(dates, places);
    else if (source === "bocyl") events = await searchBocyl(from, to, places);
    else events = await searchBopLeon(dates, places);
    return NextResponse.json({
      events: dedupeOfficialEvents(events),
      source,
      from,
      to,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo consultar la fuente oficial.",
      },
      { status: 502 },
    );
  }
}
