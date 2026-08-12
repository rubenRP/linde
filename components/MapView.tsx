"use client";

import { Layers3 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CircleMarker,
  MapContainer,
  Polygon,
  TileLayer,
  Tooltip,
  WMSTileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { latLngBounds } from "leaflet";

import type { Owner, ParcelGeometry, Property } from "@/lib/types";
import { getPlanningProviders } from "@/lib/planning/links";

const CYL_WMS = "https://idecyl.jcyl.es/geoserver/urbanismo/wms";
const PLANNING_LAYERS = [
  { id: "plau_cyl_clasificacion", label: "Clasificación", color: "#b55c44" },
  { id: "plau_cyl_categorias_desagrupa", label: "Categorías", color: "#d9a441" },
  { id: "plau_cyl_sectores", label: "Sectores", color: "#477f78" },
] as const;

type MapViewProps = {
  properties: Property[];
  owners: Owner[];
  parcelGeometries: Record<string, ParcelGeometry>;
  selectedId: string | null;
  onSelect: (propertyId: string | null) => void;
  affectedMunicipalities: Set<string>;
};

function MapViewport({ properties }: { properties: Property[] }) {
  const map = useMap();
  const coordinateKey = properties
    .filter((property) => property.lat != null && property.lng != null)
    .map((property) => `${property.lat},${property.lng}`)
    .join("|");

  useEffect(() => {
    const points = coordinateKey
      .split("|")
      .filter(Boolean)
      .map((pair) => pair.split(",").map(Number) as [number, number]);
    if (points.length === 0) return;
    if (points.length === 1) {
      map.flyTo(points[0], 16, { duration: 0.8 });
      return;
    }
    map.fitBounds(latLngBounds(points), {
      padding: [52, 52],
      maxZoom: 16,
      animate: true,
      duration: 0.7,
    });
  }, [coordinateKey, map]);

  return null;
}

function DeselectOnMap({ onDeselect }: { onDeselect: () => void }) {
  useMapEvents({ click: onDeselect });
  return null;
}

function SelectedParcelViewport({
  parcel,
}: {
  parcel: ParcelGeometry | undefined;
}) {
  const map = useMap();
  const reference = parcel?.referenciaCatastral;

  useEffect(() => {
    if (!parcel) return;
    const points = parcel.polygons.flatMap((polygon) => polygon[0] ?? []);
    if (points.length === 0) return;
    const rightPadding = Math.min(380, map.getSize().x * 0.45);
    map.fitBounds(latLngBounds(points), {
      paddingTopLeft: [42, 70],
      paddingBottomRight: [rightPadding, 70],
      maxZoom: 19,
      animate: true,
      duration: 0.55,
    });
  }, [map, parcel, reference]);

  return null;
}

export default function MapView({
  properties,
  owners,
  parcelGeometries,
  selectedId,
  onSelect,
  affectedMunicipalities,
}: MapViewProps) {
  const t = useTranslations("map");
  const common = useTranslations("common");
  const [planningLayers, setPlanningLayers] = useState<string[]>([]);
  const ownersById = new Map(owners.map((owner) => [owner.id, owner]));
  const propertiesByParcel = new Map<string, Property>();
  for (const property of properties) {
    const reference = property.referenciaCatastral.slice(0, 14);
    if (!propertiesByParcel.has(reference) || property.id === selectedId) {
      propertiesByParcel.set(reference, property);
    }
  }
  const selectedProperty = properties.find(
    (property) => property.id === selectedId,
  );
  const selectedParcel = selectedProperty
    ? parcelGeometries[selectedProperty.referenciaCatastral.slice(0, 14)]
    : undefined;
  const planningAvailable = properties.some((property) =>
    getPlanningProviders(property.provincia).some(
      (provider) => provider.id === "castilla-y-leon",
    ),
  );

  return (
    <div className="map-wrapper">
      <MapContainer
        center={[42.575, -6.36]}
        className="map"
        zoom={12}
        zoomControl
      >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <WMSTileLayer
        attribution={t("cadastreAttribution")}
        format="image/png"
        layers="CP.CadastralParcel"
        opacity={0.42}
        transparent
        url="https://ovc.catastro.meh.es/cartografia/INSPIRE/spadgcwms.aspx"
        version="1.3.0"
      />
      {planningLayers.length > 0 && (
        <WMSTileLayer
          attribution="Planeamiento © Junta de Castilla y León"
          format="image/png"
          layers={planningLayers.join(",")}
          opacity={0.48}
          transparent
          url={CYL_WMS}
          version="1.1.1"
        />
      )}
      <MapViewport properties={properties} />
      <SelectedParcelViewport parcel={selectedParcel} />
      <DeselectOnMap onDeselect={() => onSelect(null)} />

      {[...propertiesByParcel.entries()].map(([reference, property]) => {
        const parcel = parcelGeometries[reference];
        if (!parcel) return null;
        const owner = ownersById.get(property.ownerId);
        const selected = property.id === selectedId;
        const affected =
          property.municipio != null &&
          affectedMunicipalities.has(property.municipio);
        return parcel.polygons.map((polygon, index) => (
          <Polygon
            bubblingMouseEvents={false}
            className="parcel-shape"
            eventHandlers={{ click: () => onSelect(property.id) }}
            key={`${property.id}:${index}`}
            pathOptions={{
              color: owner?.color ?? "#173f3b",
              fillColor: owner?.color ?? "#173f3b",
              fillOpacity: selected ? 0.34 : 0.13,
              opacity: selected ? 1 : 0.78,
              weight: selected ? 4 : 2,
              dashArray: affected ? "7 5" : undefined,
            }}
            positions={polygon}
          />
        ));
      })}

      {properties.map((property) => {
        if (property.lat == null || property.lng == null) return null;
        const owner = ownersById.get(property.ownerId);
        const selected = property.id === selectedId;
        const affected =
          property.municipio != null &&
          affectedMunicipalities.has(property.municipio);

        return (
          <CircleMarker
            bubblingMouseEvents={false}
            center={[property.lat, property.lng]}
            className={selected ? "map-marker map-marker--selected" : "map-marker"}
            eventHandlers={{ click: () => onSelect(property.id) }}
            fillColor={owner?.color ?? "#173f3b"}
            fillOpacity={selected ? 1 : 0.86}
            key={property.id}
            pathOptions={{
              color: "#fff",
              opacity: 1,
              weight: selected ? 4 : 2,
            }}
            radius={selected ? 11 : affected ? 10 : 8}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              <strong>{property.uso ?? common("property")}</strong>
              <span>{owner?.name}</span>
              {affected && <span>{t("officialNotice")}</span>}
            </Tooltip>
          </CircleMarker>
        );
      })}
      </MapContainer>
      {planningAvailable && (
        <div className="planning-layer-control">
          <strong>
            <Layers3 aria-hidden size={14} />
            {t("planningLayers")}
          </strong>
          {PLANNING_LAYERS.map((layer) => (
            <label key={layer.id}>
              <input
                checked={planningLayers.includes(layer.id)}
                onChange={(event) =>
                  setPlanningLayers((current) =>
                    event.target.checked
                      ? [...current, layer.id]
                      : current.filter((id) => id !== layer.id),
                  )
                }
                type="checkbox"
              />
              <i style={{ background: layer.color }} />
              {layer.label}
            </label>
          ))}
          <small>{t("planningInformational")}</small>
        </div>
      )}
    </div>
  );
}
