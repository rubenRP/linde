/**
 * Renders the PDF report with synthetic data so the layout can be iterated on
 * without importing a real Catastro export. Run with `npm run preview:pdf`.
 */
import { renderToFile } from "@react-pdf/renderer";

import { PropertyReport } from "../lib/pdf/PropertyReport";
import type { Owner, Property } from "../lib/types";

const owners: Owner[] = [
  { id: "abuela", name: "Abuela", color: "#D85A38" },
  { id: "madre", name: "Madre", color: "#147D73" },
];
const locale = process.argv[2] === "en" ? "en" : "es";

const PLACES = [
  "VALDERREGUERAS",
  "EL ALBARIN",
  "LA VEIGA",
  "LOS GANDARONES",
  "PRADO DE LA VILLA",
  "EL ESCOBALIN",
];

function makeProperty(index: number): Property {
  const owner = owners[index % 2];
  const urban = index % 9 === 0;

  return {
    id: `${owner.id}:${index}`,
    ownerId: owner.id,
    nature: urban ? "urbano" : "rustico",
    referenciaCatastral: `${9872000 + index}VH5797S0001WX`,
    direccion: urban
      ? `CL EJEMPLO ${index} MUNICIPIO 24317-PROVINCIA`
      : `Polígono ${30 + (index % 5)} Parcela ${100 + index * 7} ${PLACES[index % PLACES.length]}. MUNICIPIO (PROVINCIA)`,
    derechoPct: index % 4 === 0 ? 50 : 100,
    superficieConstruidaM2: urban ? 90 + index * 3 : null,
    superficieParcelaM2: urban ? 200 + index : 1200 + index * 137,
    uso: urban ? "Residencial" : "Agrario",
    valorSuelo: 120 + index * 11,
    valorConstruccion: urban ? 7800 + index * 40 : null,
    valorCatastral: 140 + index * 63,
    lat: index % 11 === 0 ? null : 42.57,
    lng: index % 11 === 0 ? null : -6.37,
  };
}

const properties = Array.from({ length: 34 }, (_, index) =>
  makeProperty(index),
);

await renderToFile(
  <PropertyReport
    filters={{
      owners: owners.map((owner) => owner.name),
      allOwnersSelected: true,
      nature: "todos",
      usage: "todos",
      search: "",
    }}
    locale={locale}
    owners={owners}
    parcelGeometries={{
      "9872000VH5797S": {
        referenciaCatastral: "9872000VH5797S",
        polygons: [],
        officialAreaM2: 1187,
        calculatedAreaM2: 1187,
        perimeterM: 142,
        edgeLengthsM: [],
      },
    }}
    properties={properties}
  />,
  `/tmp/linde-report-preview-${locale}.pdf`,
);

console.log(`written /tmp/linde-report-preview-${locale}.pdf`);
