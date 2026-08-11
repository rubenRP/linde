import {
  ExternalLink,
  LoaderCircle,
  MapPin,
  Pentagon,
  Ruler,
  X,
} from "lucide-react";

import type { Owner, ParcelGeometry, Property } from "@/lib/types";

type PropertyPanelProps = {
  property: Property;
  owner?: Owner;
  parcel?: ParcelGeometry;
  parcelLoading: boolean;
  parcelError: string | null;
  onClose: () => void;
};

const numberFormatter = new Intl.NumberFormat("es-ES");
const currencyFormatter = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

function formatArea(value: number | null) {
  return value == null ? "—" : `${numberFormatter.format(value)} m²`;
}

function formatCurrency(value: number | null) {
  return value == null ? "—" : currencyFormatter.format(value);
}

function formatLength(value: number) {
  return `${numberFormatter.format(Number(value.toFixed(1)))} m`;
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
  onClose,
}: PropertyPanelProps) {
  const rc1 = property.referenciaCatastral.slice(0, 7);
  const rc2 = property.referenciaCatastral.slice(7, 14);
  const catastroUrl = `https://www1.sedecatastro.gob.es/CYCBienInmueble/OVCListaBienes.aspx?RC1=${rc1}&RC2=${rc2}`;

  return (
    <aside className="property-panel" aria-label="Detalle del inmueble">
      <div className="property-panel__top">
        <span className="property-panel__eyebrow">
          {owner && (
            <i style={{ backgroundColor: owner.color }} aria-hidden />
          )}
          {owner?.name ?? "Sin propietario"} · {property.nature}
        </span>
        <button
          aria-label="Cerrar detalle"
          className="icon-button"
          onClick={onClose}
          type="button"
        >
          <X size={19} />
        </button>
      </div>

      <h2>{property.uso ?? "Inmueble"}</h2>
      <p className="property-panel__address">
        <MapPin aria-hidden size={16} />
        {property.direccion}
      </p>

      <div className="property-panel__measure">
        <Ruler aria-hidden size={18} />
        <div>
          <span>Parcela</span>
          <strong>{formatArea(property.superficieParcelaM2)}</strong>
        </div>
        <div>
          <span>Construidos</span>
          <strong>{formatArea(property.superficieConstruidaM2)}</strong>
        </div>
      </div>

      <section className="parcel-dimensions">
        <div className="parcel-dimensions__heading">
          <span>
            <Pentagon aria-hidden size={16} />
            Contorno catastral
          </span>
          {parcel && <small>Geometría oficial</small>}
        </div>

        {parcelLoading && (
          <p className="parcel-message">
            <LoaderCircle className="spin" aria-hidden size={15} />
            Midiendo los límites…
          </p>
        )}
        {parcelError && <p className="parcel-message">{parcelError}</p>}
        {parcel && (
          <>
            <div className="parcel-dimensions__metrics">
              <div>
                <span>Área oficial</span>
                <strong>{formatArea(parcel.officialAreaM2)}</strong>
              </div>
              <div>
                <span>Perímetro</span>
                <strong>{formatLength(parcel.perimeterM)}</strong>
              </div>
            </div>
            <details className="parcel-edges">
              <summary>
                {parcel.edgeLengthsM.length} lados medidos
                <span>Ver dimensiones</span>
              </summary>
              <ol>
                {parcel.edgeLengthsM.map((length, index) => (
                  <li key={`${index}:${length}`}>
                    <span>Lado {index + 1}</span>
                    <strong>{formatLength(length)}</strong>
                  </li>
                ))}
              </ol>
              <p>
                Longitudes calculadas sobre el contorno oficial; pueden variar
                ligeramente respecto a una medición topográfica.
              </p>
            </details>
          </>
        )}
      </section>

      <dl className="property-panel__details">
        <DetailRow
          label="Referencia"
          value={<code>{property.referenciaCatastral}</code>}
        />
        <DetailRow
          label="Derecho"
          value={`${numberFormatter.format(property.derechoPct)} %`}
        />
        <DetailRow label="Valor del suelo" value={formatCurrency(property.valorSuelo)} />
        <DetailRow
          label="Valor construcción"
          value={formatCurrency(property.valorConstruccion)}
        />
        <DetailRow
          label="Valor catastral"
          value={formatCurrency(property.valorCatastral)}
        />
        {property.nif && <DetailRow label="NIF del archivo" value={property.nif} />}
      </dl>

      <a
        className="property-panel__link"
        href={catastroUrl}
        rel="noreferrer"
        target="_blank"
      >
        Abrir en la Sede del Catastro
        <ExternalLink aria-hidden size={16} />
      </a>
    </aside>
  );
}
