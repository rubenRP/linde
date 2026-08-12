"use client";

import {
  Bell,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  SquareCheckBig,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import {
  inspectOfficialCoverage,
  searchOfficialEnvironment,
} from "@/lib/official/client";
import {
  isParcelRelevant,
  scoreOfficialEvents,
} from "@/lib/official/relevance";
import {
  loadOfficialPreferences,
  saveOfficialPreferences,
} from "@/lib/store";
import type {
  OfficialEvent,
  OfficialEventCategory,
  OfficialMatchLevel,
  OfficialSourceId,
  Property,
} from "@/lib/types";

const SOURCES: Array<{ id: OfficialSourceId; label: string }> = [
  { id: "boe", label: "BOE" },
  { id: "bocyl", label: "BOCYL" },
  { id: "bop-leon", label: "BOP León" },
];

function compact(value: string): string {
  return value.replaceAll("-", "");
}

function iso(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function resolveRange(input: {
  custom: boolean;
  customFrom: string;
  customTo: string;
  rangeDays: 30 | 90 | 365;
  today: string;
}): { from: string; to: string } | null {
  const to = input.custom ? input.customTo : input.today;
  const from = input.custom
    ? input.customFrom
    : iso(new Date(Date.now() - (input.rangeDays - 1) * 86_400_000));
  if (!from || !to || from > to) return null;
  if (new Date(to).getTime() - new Date(from).getTime() > 364 * 86_400_000) {
    return null;
  }
  return { from: compact(from), to: compact(to) };
}

function sameCachedEvents(
  current: OfficialEvent[],
  next: OfficialEvent[],
): boolean {
  if (current === next) return true;
  if (current.length !== next.length) return false;
  return current.every((event, index) => event.id === next[index]?.id);
}

export function OfficialEnvironmentDrawer({
  municipalities,
  properties,
  onAffectedOnlyChange,
  onResults,
}: {
  municipalities: string[];
  properties: Property[];
  onAffectedOnlyChange: (value: boolean) => void;
  onResults: (events: OfficialEvent[], enabled: boolean) => void;
}) {
  const t = useTranslations("official");
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [rangeDays, setRangeDays] = useState<30 | 90 | 365>(90);
  const [today] = useState(() => iso(new Date()));
  const [customFrom, setCustomFrom] = useState(today);
  const [customTo, setCustomTo] = useState(today);
  const [custom, setCustom] = useState(false);
  const [sources, setSources] = useState<OfficialSourceId[]>([
    "boe",
    "bocyl",
    "bop-leon",
  ]);
  const [rawEvents, setRawEvents] = useState<OfficialEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [errors, setErrors] = useState<
    Partial<Record<OfficialSourceId, string>>
  >({});
  const [query, setQuery] = useState("");
  const [municipality, setMunicipality] = useState("all");
  const [category, setCategory] = useState<"all" | OfficialEventCategory>("all");
  const [matchLevel, setMatchLevel] = useState<"all" | OfficialMatchLevel>("all");
  const [order, setOrder] = useState<"date" | "relevance">("relevance");
  const [includeGeneral, setIncludeGeneral] = useState(false);
  const [affectedOnly, setAffectedOnly] = useState(false);
  const [hasCache, setHasCache] = useState(false);
  const [isFresh, setIsFresh] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    loadOfficialPreferences().then((preferences) => {
      setRangeDays(preferences.rangeDays);
      setSources(preferences.sources);
      setIncludeGeneral(preferences.includeGeneralMunicipal);
      setPreferencesReady(true);
    });
    return () => controller.current?.abort();
  }, []);

  const activeRange = useMemo(
    () =>
      resolveRange({
        custom,
        customFrom,
        customTo,
        rangeDays,
        today,
      }),
    [custom, customFrom, customTo, rangeDays, today],
  );
  const municipalitiesKey = municipalities.join("|");
  const sourcesKey = sources.join("|");

  useEffect(() => {
    if (!preferencesReady || !activeRange) return;
    let cancelled = false;
    const places = municipalitiesKey
      ? municipalitiesKey.split("|")
      : [];
    const selectedSources = sourcesKey
      .split("|")
      .filter(Boolean) as OfficialSourceId[];
    inspectOfficialCoverage({
      sources: selectedSources,
      municipalities: places,
      from: activeRange.from,
      to: activeRange.to,
    }).then((coverage) => {
      if (cancelled) return;
      setHasCache(coverage.hasCache);
      setIsFresh(coverage.isFresh);
      setRawEvents((current) =>
        sameCachedEvents(current, coverage.events) ? current : coverage.events,
      );
      if (coverage.hasCache && !dismissed) {
        setEnabled(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    activeRange,
    dismissed,
    municipalitiesKey,
    preferencesReady,
    sourcesKey,
  ]);

  const scoredEvents = useMemo(
    () => scoreOfficialEvents(rawEvents, properties),
    [properties, rawEvents],
  );

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");
    const events = scoredEvents.filter(
      (event) =>
        (includeGeneral || isParcelRelevant(event)) &&
        (!normalizedQuery ||
          `${event.title} ${event.snippet}`
            .toLocaleLowerCase("es")
            .includes(normalizedQuery)) &&
        (municipality === "all" ||
          event.matchedMunicipalities.includes(municipality)) &&
        (category === "all" || event.category === category) &&
        (matchLevel === "all" || event.matchLevel === matchLevel),
    );
    return events.sort((a, b) =>
      order === "date"
        ? b.date.localeCompare(a.date)
        : (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
          b.date.localeCompare(a.date),
    );
  }, [
    category,
    includeGeneral,
    matchLevel,
    municipality,
    order,
    query,
    scoredEvents,
  ]);

  const resultsSignature = useMemo(
    () =>
      `${enabled}|${filteredEvents
        .map(
          (event) =>
            `${event.id}:${event.matchLevel}:${event.relevanceScore ?? 0}`,
        )
        .join(",")}`,
    [enabled, filteredEvents],
  );
  const lastResultsSignature = useRef<string | null>(null);

  useEffect(() => {
    if (lastResultsSignature.current === resultsSignature) return;
    lastResultsSignature.current = resultsSignature;
    onResults(enabled ? filteredEvents : [], enabled);
  }, [enabled, filteredEvents, onResults, resultsSignature]);

  function toggleSource(source: OfficialSourceId) {
    setSources((current) =>
      current.includes(source)
        ? current.filter((item) => item !== source)
        : [...current, source],
    );
  }

  async function persistPreferences(next?: {
    includeGeneralMunicipal?: boolean;
    rangeDays?: 30 | 90 | 365;
    sources?: OfficialSourceId[];
  }) {
    await saveOfficialPreferences({
      rangeDays: next?.rangeDays ?? rangeDays,
      sources: next?.sources ?? sources,
      includeGeneralMunicipal:
        next?.includeGeneralMunicipal ?? includeGeneral,
    });
  }

  async function runSearch() {
    if (loading || sources.length === 0 || municipalities.length === 0) return;
    const range = activeRange;
    if (!range) {
      setErrors({
        boe:
          custom && customFrom && customTo && customFrom <= customTo
            ? t("maximumRange")
            : t("invalidRange"),
      });
      return;
    }
    controller.current?.abort();
    const nextController = new AbortController();
    controller.current = nextController;
    setEnabled(true);
    setDismissed(false);
    setLoading(true);
    setErrors({});
    setProgress({ completed: 0, total: 0 });
    await persistPreferences();
    try {
      const result = await searchOfficialEnvironment({
        sources,
        municipalities,
        from: range.from,
        to: range.to,
        signal: nextController.signal,
        forceRefresh: hasCache,
        onProgress: ({ completed, total, errors: nextErrors }) => {
          setProgress({ completed, total });
          setErrors(nextErrors);
        },
      });
      setRawEvents(result.events);
      setErrors(result.errors);
      setHasCache(true);
      setIsFresh(Object.keys(result.errors).length === 0);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setErrors({
          boe: error instanceof Error ? error.message : t("loadError"),
        });
      }
    } finally {
      if (controller.current === nextController) {
        setLoading(false);
        controller.current = null;
      }
    }
  }

  function stop() {
    controller.current?.abort();
    controller.current = null;
    setLoading(false);
  }

  function disable() {
    stop();
    setDismissed(true);
    setEnabled(false);
    setAffectedOnly(false);
    onAffectedOnlyChange(false);
  }

  const actionLabel = loading
    ? t("searching")
    : hasCache
      ? t("update")
      : t("search");
  const ActionIcon = hasCache ? RefreshCw : Bell;
  const hiddenGeneralCount = scoredEvents.filter(
    (event) => !isParcelRelevant(event),
  ).length;

  return (
    <section className="official-drawer" data-open={open}>
      <button
        className="official-drawer__heading"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <ShieldCheck aria-hidden size={16} />
        <span>
          <strong>{t("title")}</strong>
          <small>{t("privacy")}</small>
        </span>
        {enabled && <i>{filteredEvents.length}</i>}
      </button>
      {open && (
        <div className="official-drawer__body">
          <div className="official-presets">
            {([30, 90, 365] as const).map((days) => (
              <button
                data-selected={!custom && rangeDays === days}
                key={days}
                onClick={() => {
                  setCustom(false);
                  setRangeDays(days);
                  void persistPreferences({ rangeDays: days });
                }}
                type="button"
              >
                {days}d
              </button>
            ))}
            <button
              data-selected={custom}
              onClick={() => setCustom(true)}
              type="button"
            >
              {t("custom")}
            </button>
          </div>
          {custom && (
            <div className="official-date-row">
              <input
                aria-label={t("from")}
                max={customTo}
                onChange={(event) => setCustomFrom(event.target.value)}
                type="date"
                value={customFrom}
              />
              <input
                aria-label={t("to")}
                max={today}
                min={customFrom}
                onChange={(event) => setCustomTo(event.target.value)}
                type="date"
                value={customTo}
              />
            </div>
          )}
          <div className="official-sources">
            {SOURCES.map((source) => {
              const selected = sources.includes(source.id);
              return (
                <button
                  aria-pressed={selected}
                  key={source.id}
                  onClick={() => toggleSource(source.id)}
                  type="button"
                >
                  {selected ? (
                    <SquareCheckBig aria-hidden size={13} />
                  ) : (
                    <Square aria-hidden size={13} />
                  )}
                  {source.label}
                </button>
              );
            })}
          </div>
          <div className="official-drawer__actions">
            <button
              disabled={
                loading ||
                sources.length === 0 ||
                municipalities.length === 0 ||
                (hasCache && isFresh)
              }
              onClick={runSearch}
              type="button"
            >
              {loading ? (
                <LoaderCircle className="spin" size={14} />
              ) : (
                <ActionIcon size={14} />
              )}
              {actionLabel}
            </button>
            {loading && (
              <button onClick={stop} type="button">
                <X size={13} />
                {t("cancel")}
              </button>
            )}
            {enabled && !loading && (
              <button onClick={disable} type="button">
                {t("disable")}
              </button>
            )}
          </div>
          {municipalities.length === 0 && (
            <p className="official-source-error">{t("needsFilteredMunicipality")}</p>
          )}
          {hasCache && isFresh && !loading && (
            <p className="official-drawer__coverage">{t("upToDate")}</p>
          )}
          {loading && progress.total > 0 && (
            <div className="official-progress">
              <div className="official-progress__track" aria-hidden>
                <span
                  style={{
                    width: `${(progress.completed / progress.total) * 100}%`,
                  }}
                />
              </div>
              <small>{t("progress", progress)}</small>
            </div>
          )}
          {enabled && (
            <div className="official-filters">
              <label className="search-field">
                <Search aria-hidden size={14} />
                <input
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("filterText")}
                  value={query}
                />
              </label>
              <select
                aria-label={t("municipality")}
                onChange={(event) => setMunicipality(event.target.value)}
                value={municipality}
              >
                <option value="all">{t("allMunicipalities")}</option>
                {municipalities.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <div className="official-filter-row">
                <select
                  aria-label={t("category")}
                  onChange={(event) =>
                    setCategory(event.target.value as typeof category)
                  }
                  value={category}
                >
                  <option value="all">{t("allCategories")}</option>
                  <option value="expropiacion">{t("expropriation")}</option>
                  <option value="planeamiento">{t("planning")}</option>
                  <option value="otro_oficial">{t("other")}</option>
                </select>
                <select
                  aria-label={t("relevance")}
                  onChange={(event) =>
                    setMatchLevel(event.target.value as typeof matchLevel)
                  }
                  value={matchLevel}
                >
                  <option value="all">{t("allRelevance")}</option>
                  <option value="municipio">{t("municipalMention")}</option>
                  <option value="parcela">{t("parcelImpact")}</option>
                </select>
                <select
                  aria-label={t("order")}
                  onChange={(event) =>
                    setOrder(event.target.value as typeof order)
                  }
                  value={order}
                >
                  <option value="relevance">{t("byRelevance")}</option>
                  <option value="date">{t("byDate")}</option>
                </select>
              </div>
              <label className="official-affected-only">
                <input
                  checked={includeGeneral}
                  onChange={(event) => {
                    const next = event.target.checked;
                    setIncludeGeneral(next);
                    void persistPreferences({ includeGeneralMunicipal: next });
                  }}
                  type="checkbox"
                />
                {t("includeGeneral")}
                {!includeGeneral && hiddenGeneralCount > 0 && (
                  <small>
                    {t("hiddenGeneral", { count: hiddenGeneralCount })}
                  </small>
                )}
              </label>
              <label className="official-affected-only">
                <input
                  checked={affectedOnly}
                  onChange={(event) => {
                    setAffectedOnly(event.target.checked);
                    onAffectedOnlyChange(event.target.checked);
                  }}
                  type="checkbox"
                />
                {t("affectedOnly")}
              </label>
            </div>
          )}
          {Object.entries(errors).map(([source, message]) => (
            <p className="official-source-error" key={source}>
              {SOURCES.find((item) => item.id === source)?.label}: {message}
            </p>
          ))}
          {enabled && !loading && (
            <p className="official-drawer__coverage">
              {t("results", { count: filteredEvents.length })} · {t("coverage")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
