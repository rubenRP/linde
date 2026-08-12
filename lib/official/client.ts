"use client";

import {
  loadOfficialCache,
  saveOfficialCache,
} from "../store.ts";
import { normalizePlaceName } from "../catastro/location.ts";
import { dedupeOfficialEvents } from "./core.ts";
import type {
  OfficialEvent,
  OfficialSearchWindow,
  OfficialSourceId,
} from "../types.ts";

export const OFFICIAL_CACHE_TTL_MS = 24 * 60 * 60_000;

export type DateWindow = { from: string; to: string };

export type OfficialCoverageStatus = {
  hasCache: boolean;
  isFresh: boolean;
  events: OfficialEvent[];
};

function utcDate(value: string): Date {
  return new Date(
    Date.UTC(
      Number(value.slice(0, 4)),
      Number(value.slice(4, 6)) - 1,
      Number(value.slice(6, 8)),
    ),
  );
}

function compactDate(value: Date): string {
  return value.toISOString().slice(0, 10).replaceAll("-", "");
}

export function monthlyWindows(from: string, to: string): DateWindow[] {
  const finish = utcDate(to);
  const windows: DateWindow[] = [];
  for (let cursor = utcDate(from); cursor <= finish; ) {
    const windowEnd = new Date(
      Math.min(
        finish.getTime(),
        Date.UTC(
          cursor.getUTCFullYear(),
          cursor.getUTCMonth() + 1,
          cursor.getUTCDate() - 1,
        ),
        cursor.getTime() + 30 * 86_400_000,
      ),
    );
    windows.push({ from: compactDate(cursor), to: compactDate(windowEnd) });
    cursor = new Date(windowEnd.getTime() + 86_400_000);
  }
  return windows;
}

export function municipalityCacheKey(municipalities: string[]): string {
  return municipalities
    .map(normalizePlaceName)
    .sort((a, b) => a.localeCompare(b))
    .join("|");
}

function filterCachedEvents(
  events: OfficialEvent[],
  input: {
    sources: OfficialSourceId[];
    municipalities: string[];
    from: string;
    to: string;
  },
): OfficialEvent[] {
  const selectedPlaces = new Set(input.municipalities.map(normalizePlaceName));
  return dedupeOfficialEvents(
    events.filter(
      (event) =>
        input.sources.includes(event.source) &&
        event.date >= input.from &&
        event.date <= input.to &&
        event.matchedMunicipalities.some((place) =>
          selectedPlaces.has(normalizePlaceName(place)),
        ),
    ),
  );
}

function coverageForJobs(
  cache: Awaited<ReturnType<typeof loadOfficialCache>>,
  jobs: Array<{ source: OfficialSourceId; from: string; to: string }>,
  placesKey: string,
  freshAfter: number,
): { hasCache: boolean; isFresh: boolean } {
  let covered = 0;
  let fresh = 0;
  for (const job of jobs) {
    const window = cache.windows.find(
      (entry) =>
        entry.source === job.source &&
        entry.from === job.from &&
        entry.to === job.to &&
        entry.municipalitiesKey === placesKey,
    );
    if (!window) continue;
    covered += 1;
    if (Date.parse(window.fetchedAt) >= freshAfter) fresh += 1;
  }
  return {
    hasCache: covered > 0,
    isFresh: jobs.length > 0 && fresh === jobs.length,
  };
}

export async function inspectOfficialCoverage(input: {
  sources: OfficialSourceId[];
  municipalities: string[];
  from: string;
  to: string;
}): Promise<OfficialCoverageStatus> {
  if (input.municipalities.length === 0 || input.sources.length === 0) {
    return { hasCache: false, isFresh: false, events: [] };
  }
  const cache = await loadOfficialCache();
  const placesKey = municipalityCacheKey(input.municipalities);
  const windows = monthlyWindows(input.from, input.to);
  const jobs = input.sources.flatMap((source) =>
    windows.map((window) => ({ source, ...window })),
  );
  const events = filterCachedEvents(cache.events, input);
  const coverage = coverageForJobs(
    cache,
    jobs,
    placesKey,
    Date.now() - OFFICIAL_CACHE_TTL_MS,
  );
  return {
    hasCache: coverage.hasCache || events.length > 0,
    isFresh: coverage.isFresh,
    events,
  };
}

export async function searchOfficialEnvironment(input: {
  sources: OfficialSourceId[];
  municipalities: string[];
  from: string;
  to: string;
  signal: AbortSignal;
  forceRefresh?: boolean;
  onProgress?: (progress: {
    completed: number;
    total: number;
    source: OfficialSourceId;
    errors: Partial<Record<OfficialSourceId, string>>;
  }) => void;
}): Promise<{
  events: OfficialEvent[];
  errors: Partial<Record<OfficialSourceId, string>>;
}> {
  const cache = await loadOfficialCache();
  const placesKey = municipalityCacheKey(input.municipalities);
  const windows = monthlyWindows(input.from, input.to);
  const jobs = input.sources.flatMap((source) =>
    windows.map((window) => ({ source, ...window })),
  );
  const freshAfter = Date.now() - OFFICIAL_CACHE_TTL_MS;
  const errors: Partial<Record<OfficialSourceId, string>> = {};
  let completed = 0;

  for (const job of jobs) {
    if (input.signal.aborted) throw new DOMException("Aborted", "AbortError");
    const existing = cache.windows.find(
      (window) =>
        window.source === job.source &&
        window.from === job.from &&
        window.to === job.to &&
        window.municipalitiesKey === placesKey,
    );
    const covered =
      !input.forceRefresh &&
      existing != null &&
      Date.parse(existing.fetchedAt) >= freshAfter;
    if (!covered) {
      try {
        const response = await fetch("/api/official/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: job.source,
            municipalities: input.municipalities,
            from: job.from,
            to: job.to,
          }),
          signal: input.signal,
        });
        const body = (await response.json()) as {
          events?: OfficialEvent[];
          error?: string;
          fetchedAt?: string;
        };
        if (!response.ok) throw new Error(body.error ?? "Error de consulta");
        cache.events = dedupeOfficialEvents([
          ...cache.events,
          ...(body.events ?? []),
        ]);
        const fetchedAt = body.fetchedAt ?? new Date().toISOString();
        const window: OfficialSearchWindow = {
          source: job.source,
          from: job.from,
          to: job.to,
          municipalitiesKey: placesKey,
          fetchedAt,
        };
        cache.windows = [
          ...cache.windows.filter(
            (entry) =>
              !(
                entry.source === window.source &&
                entry.from === window.from &&
                entry.to === window.to &&
                entry.municipalitiesKey === placesKey
              ),
          ),
          window,
        ];
        await saveOfficialCache(cache);
      } catch (error) {
        if (input.signal.aborted) throw error;
        errors[job.source] =
          error instanceof Error ? error.message : "Error de consulta";
      }
    }
    completed += 1;
    input.onProgress?.({ completed, total: jobs.length, source: job.source, errors });
  }

  return {
    events: filterCachedEvents(cache.events, input),
    errors,
  };
}
