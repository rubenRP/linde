"use client";

import {
  ExternalLink,
  Landmark,
  LoaderCircle,
  MapPin,
  Pentagon,
  Ruler,
  Trash2,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { getPlanningLinks } from "@/lib/planning/links";
import type {
  OfficialEvent,
  Owner,
  ParcelGeometry,
  Property,
} from "@/lib/types";

type PropertyPanelProps = {
  property: Property;
  owner?: Owner;
  parcel?: ParcelGeometry;
  parcelLoading: boolean;
  parcelError: string | null;
  officialEvents: OfficialEvent[];
  officialEnvironmentEnabled: boolean;
  onClose: () => void;
  onRemove: (propertyId: string) => void;
};

function formatArea(value: number | null, formatter: Intl.NumberFormat) {
  return value == null ? "—" : `${formatter.format(value)} m²`;
}

function formatCurrency(value: number | null, formatter: Intl.NumberFormat) {
  return value == null ? "—" : formatter.format(value);
}

function formatLength(value: number, formatter: Intl.NumberFormat) {
  return `${formatter.format(Number(value.toFixed(1)))} m`;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function PropertyPanel({
  property,
  owner,
  parcel,
  parcelLoading,
  parcelError,
  officialEvents,
  officialEnvironmentEnabled,
  onClose,
  onRemove,
}: PropertyPanelProps) {
  const locale = useLocale();
  const t = useTranslations("panel");
  const common = useTranslations("common");
  const numberFormatter = new Intl.NumberFormat(
    locale === "es" ? "es-ES" : "en-GB",
  );
  const currencyFormatter = new Intl.NumberFormat(
    locale === "es" ? "es-ES" : "en-GB",
    { style: "currency", currency: "EUR" },
  );
  const natureLabel = common(
    property.nature === "urbano"
      ? "urban"
      : property.nature === "rustico"
        ? "rural"
        : "special",
  );
  const rc1 = property.referenciaCatastral.slice(0, 7);
  const rc2 = property.referenciaCatastral.slice(7, 14);
  const catastroUrl = `https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx?RC1=${rc1}&RC2=${rc2}`;
  const planningLinks = getPlanningLinks(property.provincia);

  return (
    <aside className="property-panel" aria-label={t("aria")}>
      <div className="property-panel__top">
        <span className="property-panel__eyebrow">
          {owner && (
            <i style={{ backgroundColor: owner.color }} aria-hidden />
          )}
          {owner?.name ?? common("noOwner")} · {natureLabel}
        </span>
        <button
          aria-label={t("close")}
          className="icon-button"
          onClick={onClose}
          type="button"
        >
          <X size={19} />
        </button>
      </div>

      <h2>{property.uso ?? common("property")}</h2>
      <p className="property-panel__address">
        <MapPin aria-hidden size={16} />
        {property.direccion}
      </p>
      {property.municipio && (
        <p className="property-panel__place">
          {property.municipio}
          {property.provincia ? ` · ${property.provincia}` : ""}
        </p>
      )}

      <div className="property-panel__measure">
        <Ruler aria-hidden size={18} />
        <div>
          <span>{t("plot")}</span>
          <strong>
            {formatArea(property.superficieParcelaM2, numberFormatter)}
          </strong>
        </div>
        <div>
          <span>{t("built")}</span>
          <strong>
            {formatArea(property.superficieConstruidaM2, numberFormatter)}
          </strong>
        </div>
      </div>

      <section className="parcel-dimensions">
        <div className="parcel-dimensions__heading">
          <span>
            <Pentagon aria-hidden size={16} />
            {t("boundary")}
          </span>
          {parcel && <small>{t("officialGeometry")}</small>}
        </div>

        {parcelLoading && (
          <p className="parcel-message">
            <LoaderCircle className="spin" aria-hidden size={15} />
            {t("measuring")}
          </p>
        )}
        {parcelError && <p className="parcel-message">{parcelError}</p>}
        {parcel && (
          <>
            <div className="parcel-dimensions__metrics">
              <div>
                <span>{t("officialArea")}</span>
                <strong>
                  {formatArea(parcel.officialAreaM2, numberFormatter)}
                </strong>
              </div>
              <div>
                <span>{t("perimeter")}</span>
                <strong>{formatLength(parcel.perimeterM, numberFormatter)}</strong>
              </div>
            </div>
            <details className="parcel-edges">
              <summary>
                {t("measuredSides", { count: parcel.edgeLengthsM.length })}
                <span>{t("viewDimensions")}</span>
              </summary>
              <ol>
                {parcel.edgeLengthsM.map((length, index) => (
                  <li key={`${index}:${length}`}>
                    <span>{t("side", { number: index + 1 })}</span>
                    <strong>{formatLength(length, numberFormatter)}</strong>
                  </li>
                ))}
              </ol>
              <p>{t("measurementNote")}</p>
            </details>
          </>
        )}
      </section>

      {(officialEnvironmentEnabled || planningLinks.length > 0) && (
        <section className="official-property-events">
          <div className="official-property-events__heading">
            <Landmark aria-hidden size={16} />
            <strong>{t("officialEnvironment")}</strong>
            {officialEvents.length > 0 && <span>{officialEvents.length}</span>}
          </div>
          {officialEnvironmentEnabled && officialEvents.length === 0 && (
            <p>{t("noOfficialEvents")}</p>
          )}
          {officialEvents.map((event) => (
            <a href={event.url} key={event.id} rel="noreferrer" target="_blank">
              <span>{t(`eventCategory.${event.category}`)}</span>
              <strong>{event.title}</strong>
              <small>{event.date.replace(/(\d{4})(\d{2})(\d{2})/, "$3/$2/$1")}</small>
            </a>
          ))}
          {planningLinks.map((link) => (
            <a
              className="official-property-events__planning"
              href={link.url}
              key={link.url}
              rel="noreferrer"
              target="_blank"
            >
              <span>{t("planningViewer")}</span>
              <strong>{link.label}</strong>
              <ExternalLink aria-hidden size={14} />
            </a>
          ))}
          <p className="official-property-events__note">{t("impactDisclaimer")}</p>
        </section>
      )}

      <dl className="property-panel__details">
        <DetailRow
          label={t("reference")}
          value={<code>{property.referenciaCatastral}</code>}
        />
        <DetailRow
          label={t("ownership")}
          value={`${numberFormatter.format(property.derechoPct)} %`}
        />
        <DetailRow
          label={t("landValue")}
          value={formatCurrency(property.valorSuelo, currencyFormatter)}
        />
        <DetailRow
          label={t("buildingValue")}
          value={formatCurrency(property.valorConstruccion, currencyFormatter)}
        />
        <DetailRow
          label={t("cadastreValue")}
          value={formatCurrency(property.valorCatastral, currencyFormatter)}
        />
        {property.nif && (
          <DetailRow label={t("sourceTaxId")} value={property.nif} />
        )}
      </dl>

      <a
        className="property-panel__link"
        href={catastroUrl}
        rel="noreferrer"
        target="_blank"
      >
        {t("openCadastre")}
        <ExternalLink aria-hidden size={16} />
      </a>

      <button
        className="danger-text-button"
        onClick={() => {
          const confirmed = window.confirm(t("confirmRemove"));
          if (confirmed) onRemove(property.id);
        }}
        type="button"
      >
        <Trash2 aria-hidden size={15} />
        {t("remove")}
      </button>
    </aside>
  );
}
