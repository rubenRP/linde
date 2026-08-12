"use client";

import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUpRight,
  Bell,
  Building2,
  FileDown,
  LoaderCircle,
  LocateFixed,
  MapPinned,
  Plus,
  Search,
  ShieldCheck,
  Trees,
} from "lucide-react";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useState,
} from "react";

import { geocodeMissingProperties } from "@/lib/catastro/geocode";
import { Link } from "@/i18n/navigation";
import {
  EMPTY_DATA,
  clearAppData,
  loadAppData,
  mergeOwnerImport,
  removeOwner,
  removeProperty,
  renameOwner,
  replaceOwnerImport,
  replaceProperties,
  saveAppData,
} from "@/lib/store";
import type {
  AppData,
  OfficialEvent,
  Owner,
  ParcelGeometry,
  ParsedExport,
  Property,
  PropertyNature,
} from "@/lib/types";
import { ImportDialog, type ImportMode } from "./ImportDialog";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { OwnerFilter } from "./OwnerFilter";
import { PropertyPanel } from "./PropertyPanel";

function MapLoading() {
  const t = useTranslations("app");
  return (
    <div className="map-loading">
      <LoaderCircle className="spin" size={24} />
      {t("preparingMap")}
    </div>
  );
}

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: MapLoading,
});

const parcelRequests = new Map<string, Promise<ParcelGeometry>>();
const PARCEL_CLIENT_RETRIES = 2;

async function fetchParcelGeometry(
  parcelReference: string,
): Promise<ParcelGeometry> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= PARCEL_CLIENT_RETRIES; attempt += 1) {
    try {
      const response = await fetch(
        `/api/catastro/parcel?rc=${encodeURIComponent(parcelReference)}`,
      );
      const body = (await response.json()) as ParcelGeometry & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(body.error ?? "");
      }
      return body;
    } catch (error) {
      lastError = error;
      if (attempt >= PARCEL_CLIENT_RETRIES) break;
      await new Promise((resolve) =>
        setTimeout(resolve, 300 * 2 ** attempt),
      );
    }
  }

  throw lastError instanceof Error ? lastError : new Error("");
}

function getParcelGeometry(reference: string): Promise<ParcelGeometry> {
  const parcelReference = reference.slice(0, 14);
  const existing = parcelRequests.get(parcelReference);
  if (existing) return existing;

  const request = fetchParcelGeometry(parcelReference).catch(
    (error: unknown) => {
      parcelRequests.delete(parcelReference);
      throw error;
    },
  );
  parcelRequests.set(parcelReference, request);
  return request;
}

type NatureFilter = "todos" | PropertyNature;

export function PropertyApp() {
  const locale = useLocale();
  const t = useTranslations("app");
  const common = useTranslations("common");
  const currency = new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [loaded, setLoaded] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedOwnerIds, setSelectedOwnerIds] = useState<Set<string>>(
    new Set(),
  );
  const [nature, setNature] = useState<NatureFilter>("todos");
  const [usage, setUsage] = useState("todos");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLocaleLowerCase("es"));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [parcelGeometries, setParcelGeometries] = useState<
    Record<string, ParcelGeometry>
  >({});
  const [parcelFailure, setParcelFailure] = useState<{
    reference: string;
    message: string;
  } | null>(null);
  const [progress, setProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [officialEnvironmentEnabled, setOfficialEnvironmentEnabled] =
    useState(false);
  const [officialEvents, setOfficialEvents] = useState<OfficialEvent[]>([]);
  const [officialLoading, setOfficialLoading] = useState(false);
  const [officialError, setOfficialError] = useState<string | null>(null);
  const [affectedOnly, setAffectedOnly] = useState(false);

  useEffect(() => {
    let active = true;
    loadAppData()
      .then((stored) => {
        if (!active) return;
        setData(stored);
        setSelectedOwnerIds(new Set(stored.owners.map((owner) => owner.id)));
      })
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, []);

  const ownersById = new Map(data.owners.map((owner) => [owner.id, owner]));
  const usages = [
    ...new Set(
      data.properties.flatMap((property) =>
        property.uso ? [property.uso] : [],
      ),
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const municipalities = [
    ...new Set(
      data.properties.flatMap((property) =>
        property.municipio ? [property.municipio] : [],
      ),
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const affectedMunicipalities = new Set(
    officialEvents.flatMap((event) => event.matchedMunicipalities),
  );
  const filteredProperties = data.properties.filter((property) => {
    const searchable =
      `${property.direccion} ${property.municipio ?? ""} ${property.referenciaCatastral} ${property.uso ?? ""}`.toLocaleLowerCase(
        "es",
      );
    return (
      selectedOwnerIds.has(property.ownerId) &&
      (nature === "todos" || property.nature === nature) &&
      (usage === "todos" || property.uso === usage) &&
      (!affectedOnly ||
        (property.municipio != null &&
          affectedMunicipalities.has(property.municipio))) &&
      (!deferredSearch || searchable.includes(deferredSearch))
    );
  });
  const selectedProperty =
    data.properties.find((property) => property.id === selectedId) ?? null;
  const selectedReference = selectedProperty?.referenciaCatastral.slice(0, 14);
  const selectedParcel = selectedReference
    ? parcelGeometries[selectedReference]
    : undefined;
  const selectedParcelError =
    parcelFailure && parcelFailure.reference === selectedReference
      ? parcelFailure.message
      : null;
  const unresolvedCount = data.properties.filter(
    (property) => property.lat == null || property.lng == null,
  ).length;

  const parcelReferenceKey = [
    ...new Set(
      data.properties.map((property) =>
        property.referenciaCatastral.slice(0, 14),
      ),
    ),
  ].join("|");

  useEffect(() => {
    if (!parcelReferenceKey) return;
    let cancelled = false;
    const references = parcelReferenceKey.split("|");
    let nextIndex = 0;

    async function worker() {
      while (!cancelled && nextIndex < references.length) {
        const reference = references[nextIndex];
        nextIndex += 1;
        try {
          const geometry = await getParcelGeometry(reference);
          if (cancelled) return;
          setParcelGeometries((current) =>
            current[reference]
              ? current
              : { ...current, [reference]: geometry },
          );
        } catch {
          // A missing official contour does not prevent the property from loading.
        }
      }
    }

    // Keep concurrency low: Catastro WFS drops bursts from serverless IPs.
    void Promise.all([worker(), worker()]);
    return () => {
      cancelled = true;
    };
  }, [parcelReferenceKey]);

  useEffect(() => {
    if (!selectedReference || parcelGeometries[selectedReference]) {
      return;
    }
    let active = true;
    getParcelGeometry(selectedReference)
      .then((geometry) => {
        if (!active) return;
        setParcelGeometries((current) => ({
          ...current,
          [selectedReference]: geometry,
        }));
      })
      .catch((error: unknown) => {
        if (active) {
          setParcelFailure({
            reference: selectedReference,
            message:
                error instanceof Error && error.message
                ? error.message
                  : t("parcelUnavailable"),
          });
        }
      });
    return () => {
      active = false;
    };
  }, [parcelGeometries, selectedReference, t]);

  function toggleOwner(ownerId: string) {
    startTransition(() => {
      setSelectedOwnerIds((current) => {
        const next = new Set(current);
        if (next.has(ownerId)) next.delete(ownerId);
        else next.add(ownerId);
        return next;
      });
    });
  }

  async function persist(next: AppData) {
    setData(next);
    await saveAppData(next);
  }

  async function resolveLocations(
    base: AppData,
    properties: Property[],
  ): Promise<AppData> {
    setProgress({ completed: 0, total: properties.length });
    setStatus(t("loadingCoordinates"));
    const geocoded = await geocodeMissingProperties(properties, {
      onProgress: ({ completed, total }) =>
        setProgress({ completed, total }),
    });
    const next = replaceProperties(base, geocoded);
    await persist(next);
    const failed = geocoded.filter(
      (property) => property.lat == null || property.lng == null,
    ).length;
    setStatus(
      failed ? t("locationFailures", { count: failed }) : t("allLocated"),
    );
    setProgress(null);
    return next;
  }

  async function handleImport(
    owner: Owner,
    parsed: ParsedExport,
    mode: ImportMode,
  ) {
    const merged =
      mode === "replace"
        ? replaceOwnerImport(data, owner, parsed)
        : mergeOwnerImport(data, owner, parsed);
    setSelectedOwnerIds((current) => new Set([...current, owner.id]));
    await persist(merged);
    const importedProperties = merged.properties.filter(
      (property) =>
        property.ownerId === owner.id &&
        (property.lat == null || property.lng == null),
    );
    if (importedProperties.length > 0) {
      await resolveLocations(merged, importedProperties);
    } else {
      setStatus(
        t("imported", {
          count: parsed.properties.length,
          owner: owner.name,
        }),
      );
    }
  }

  async function handleRemoveProperty(propertyId: string) {
    const next = removeProperty(data, propertyId);
    if (selectedId === propertyId) setSelectedId(null);
    await persist(next);
    setStatus(t("propertyRemoved"));
  }

  async function handleRemoveOwner(ownerId: string) {
    const owner = data.owners.find((item) => item.id === ownerId);
    const next = removeOwner(data, ownerId);
    setSelectedOwnerIds((current) => {
      const selected = new Set(current);
      selected.delete(ownerId);
      return selected;
    });
    if (selectedProperty?.ownerId === ownerId) setSelectedId(null);
    await persist(next);
    setStatus(
      owner ? t("ownerRemoved", { name: owner.name }) : t("ownerRemovedFallback"),
    );
  }

  async function handleRenameOwner(ownerId: string, name: string) {
    try {
      await persist(renameOwner(data, ownerId, name));
      setStatus(t("ownerRenamed", { name: name.trim() }));
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : t("ownerRenameFailed"),
      );
    }
  }

  async function handleClearAll() {
    const confirmed = window.confirm(t("confirmClearAll"));
    if (!confirmed) return;
    await clearAppData();
    setData(EMPTY_DATA);
    setSelectedOwnerIds(new Set());
    setSelectedId(null);
    setParcelGeometries({});
    setParcelFailure(null);
    setProgress(null);
    setStatus(t("archiveCleared"));
  }

  async function exportPdf() {
    if (filteredProperties.length === 0 || exporting) return;
    setExporting(true);
    setStatus(t("buildingPdf"));
    try {
      const { buildPropertyReport } = await import("@/lib/pdf/PropertyReport");
      const blob = await buildPropertyReport({
        properties: filteredProperties,
        owners: data.owners.filter((owner) => selectedOwnerIds.has(owner.id)),
        parcelGeometries,
        filters: {
          owners: data.owners
            .filter((owner) => selectedOwnerIds.has(owner.id))
            .map((owner) => owner.name),
          allOwnersSelected: selectedOwnerIds.size === data.owners.length,
          nature,
          usage,
          search: search.trim(),
        },
        locale: locale === "es" ? "es" : "en",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `linde-properties-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      setStatus(t("pdfReady", { count: filteredProperties.length }));
    } catch {
      setStatus(t("pdfError"));
    } finally {
      setExporting(false);
    }
  }

  async function retryLocations() {
    const missing = data.properties.filter(
      (property) => property.lat == null || property.lng == null,
    );
    if (missing.length === 0) return;
    await resolveLocations(data, missing);
  }

  async function enableOfficialEnvironment() {
    if (officialLoading || municipalities.length === 0) return;
    setOfficialEnvironmentEnabled(true);
    setOfficialLoading(true);
    setOfficialError(null);
    const to = new Date();
    const from = new Date(to.getTime() - 29 * 86_400_000);
    const dateValue = (date: Date) =>
      date.toISOString().slice(0, 10).replaceAll("-", "");

    try {
      const response = await fetch("/api/boe/entorno", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          municipalities,
          from: dateValue(from),
          to: dateValue(to),
        }),
      });
      const body = (await response.json()) as {
        events?: OfficialEvent[];
        error?: string;
      };
      if (!response.ok) throw new Error(body.error ?? t("officialLoadError"));
      setOfficialEvents(body.events ?? []);
    } catch (error) {
      setOfficialError(
        error instanceof Error ? error.message : t("officialLoadError"),
      );
    } finally {
      setOfficialLoading(false);
    }
  }

  function disableOfficialEnvironment() {
    setOfficialEnvironmentEnabled(false);
    setOfficialEvents([]);
    setOfficialError(null);
    setAffectedOnly(false);
  }

  if (!loaded) {
    return (
      <main className="boot-screen">
        <Logo className="brand-mark" />
        <span>Linde</span>
        <LoaderCircle className="spin" size={18} />
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <Link className="brand" href="/">
          <Logo className="brand-mark" />
          <div>
            <strong>Linde</strong>
            <span>{t("archive")}</span>
          </div>
        </Link>

        <div className="header-actions">
          <LanguageSwitcher />
          {unresolvedCount > 0 && (
            <button
              className="secondary-button"
              disabled={progress != null}
              onClick={retryLocations}
              type="button"
            >
              <LocateFixed aria-hidden size={17} />
              {t("locate", { count: unresolvedCount })}
            </button>
          )}
          {data.properties.length > 0 && (
            <button
              className="secondary-button"
              disabled={exporting || filteredProperties.length === 0}
              onClick={exportPdf}
              title={
                filteredProperties.length === 0
                  ? t("nothingToExport")
                  : t("exportCount", { count: filteredProperties.length })
              }
              type="button"
            >
              {exporting ? (
                <LoaderCircle aria-hidden className="spin" size={17} />
              ) : (
                <FileDown aria-hidden size={17} />
              )}
              {t("exportPdf")}
            </button>
          )}
          {(data.owners.length > 0 || data.properties.length > 0) && (
            <button
              className="secondary-button secondary-button--danger"
              onClick={handleClearAll}
              type="button"
            >
              {t("clearArchive")}
            </button>
          )}
          <button
            className="primary-button"
            onClick={() => setImportOpen(true)}
            type="button"
          >
            <Plus aria-hidden size={18} />
            {t("importExcel")}
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="property-list">
          <div className="list-heading">
            <div>
              <span className="section-kicker">{t("yourArchive")}</span>
              <h1>
                {filteredProperties.length}
                <small>
                  {" "}
                  {common("propertyNoun", {
                    count: filteredProperties.length,
                  })}
                </small>
              </h1>
            </div>
            <MapPinned aria-hidden size={25} />
          </div>

          {data.owners.length > 0 && (
            <div className="filters">
              <OwnerFilter
                onRemove={handleRemoveOwner}
                onRename={handleRenameOwner}
                onToggle={toggleOwner}
                owners={data.owners}
                selectedOwnerIds={selectedOwnerIds}
              />

              <label className="search-field">
                <Search aria-hidden size={16} />
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("search")}
                  value={search}
                />
              </label>

              <div className="select-row">
                <label>
                  <span>{t("type")}</span>
                  <select
                    onChange={(event) =>
                      setNature(event.target.value as NatureFilter)
                    }
                    value={nature}
                  >
                    <option value="todos">{common("all")}</option>
                    <option value="urbano">{common("urban")}</option>
                    <option value="rustico">{common("rural")}</option>
                    <option value="especial">{common("special")}</option>
                  </select>
                </label>
                <label>
                  <span>{t("use")}</span>
                  <select
                    onChange={(event) => setUsage(event.target.value)}
                    value={usage}
                  >
                    <option value="todos">{common("all")}</option>
                    {usages.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <section className="official-environment">
                <div className="official-environment__copy">
                  <ShieldCheck aria-hidden size={16} />
                  <div>
                    <strong>{t("officialEnvironment")}</strong>
                    <span>{t("officialPrivacy")}</span>
                  </div>
                </div>
                {officialEnvironmentEnabled ? (
                  <>
                    <div className="official-environment__status">
                      {officialLoading ? (
                        <LoaderCircle aria-hidden className="spin" size={15} />
                      ) : (
                        <Bell aria-hidden size={15} />
                      )}
                      <span>
                        {officialLoading
                          ? t("officialLoading")
                          : t("officialResults", {
                              count: officialEvents.length,
                            })}
                      </span>
                      <button onClick={disableOfficialEnvironment} type="button">
                        {t("officialDisable")}
                      </button>
                    </div>
                    {officialEvents.length > 0 && (
                      <label className="official-environment__filter">
                        <input
                          checked={affectedOnly}
                          onChange={(event) =>
                            startTransition(() =>
                              setAffectedOnly(event.target.checked),
                            )
                          }
                          type="checkbox"
                        />
                        {t("affectedOnly")}
                      </label>
                    )}
                    {officialError && <p>{officialError}</p>}
                  </>
                ) : (
                  <button
                    className="official-environment__enable"
                    disabled={municipalities.length === 0}
                    onClick={enableOfficialEnvironment}
                    type="button"
                  >
                    {municipalities.length === 0
                      ? t("officialNeedsMunicipality")
                      : t("officialEnable", { count: municipalities.length })}
                  </button>
                )}
              </section>
            </div>
          )}

          {status && (
            <button
              className="status-line"
              onClick={() => setStatus(null)}
              type="button"
            >
              {progress && <LoaderCircle className="spin" size={14} />}
              {status}
            </button>
          )}

          <div className="list-scroll">
            {data.properties.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state__line" />
                <Trees aria-hidden size={32} />
                <h2>{t("noPropertiesTitle")}</h2>
                <p>{t("noPropertiesBody")}</p>
                <button
                  className="text-button"
                  onClick={() => setImportOpen(true)}
                  type="button"
                >
                  {t("firstImport")}
                  <ArrowUpRight aria-hidden size={16} />
                </button>
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="no-results">
                <p>{t("noResults")}</p>
                <button
                  className="text-button"
                  onClick={() => {
                    setSelectedOwnerIds(
                      new Set(data.owners.map((owner) => owner.id)),
                    );
                    setNature("todos");
                    setUsage("todos");
                    setSearch("");
                  }}
                  type="button"
                >
                  {t("clearFilters")}
                </button>
              </div>
            ) : (
              filteredProperties.map((property, index) => {
                const owner = ownersById.get(property.ownerId);
                return (
                  <button
                    className="property-row"
                    data-selected={property.id === selectedId}
                    key={property.id}
                    onClick={() => setSelectedId(property.id)}
                    style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
                    type="button"
                  >
                    <span
                      className="property-row__type"
                      style={{ color: owner?.color }}
                    >
                      {property.nature === "rustico" ? (
                        <Trees aria-hidden size={17} />
                      ) : (
                        <Building2 aria-hidden size={17} />
                      )}
                    </span>
                    <span className="property-row__copy">
                      <strong>{property.uso ?? common("property")}</strong>
                      <span>{property.direccion}</span>
                      <small>
                        <i
                          aria-hidden
                          style={{ backgroundColor: owner?.color }}
                        />
                        {owner?.name}
                        {property.lat == null && ` · ${t("unlocated")}`}
                        {property.municipio &&
                          ` · ${property.municipio}`}
                      </small>
                    </span>
                    <span className="property-row__value">
                      {property.municipio &&
                        affectedMunicipalities.has(property.municipio) && (
                          <span
                            className="property-row__official"
                            title={t("officialAffected")}
                          >
                            <Bell aria-hidden size={13} />
                            {t("officialBadge")}
                          </span>
                        )}
                      {property.valorCatastral == null
                        ? "—"
                        : currency.format(property.valorCatastral)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="map-stage" aria-label={t("mapAria")}>
          <MapView
            onSelect={setSelectedId}
            owners={data.owners}
            parcelGeometries={parcelGeometries}
            properties={filteredProperties}
            selectedId={selectedId}
            affectedMunicipalities={affectedMunicipalities}
          />
          <div className="map-caption">
            <span>{t("location")}</span>
            <span>{t("mapCredits")}</span>
          </div>
          {selectedProperty && (
            <PropertyPanel
              onClose={() => setSelectedId(null)}
              onRemove={handleRemoveProperty}
              owner={ownersById.get(selectedProperty.ownerId)}
              parcel={selectedParcel}
              parcelError={selectedParcelError}
              parcelLoading={!selectedParcel && !selectedParcelError}
              property={selectedProperty}
              officialEnvironmentEnabled={officialEnvironmentEnabled}
              officialEvents={officialEvents.filter((event) =>
                selectedProperty.municipio
                  ? event.matchedMunicipalities.includes(
                      selectedProperty.municipio,
                    )
                  : false,
              )}
            />
          )}
        </section>
      </section>

      <ImportDialog
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
        open={importOpen}
        owners={data.owners}
        progress={progress}
      />
    </main>
  );
}
