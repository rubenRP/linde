import { normalizePlaceName } from "../catastro/location.ts";

export type PlanningLink = {
  label: string;
  url: string;
};

export type PlanningProvider = {
  id: string;
  label: string;
  provinces: string[];
  capabilities: Array<"wms" | "wfs" | "download" | "viewer">;
  viewerUrl: string;
  serviceUrl?: string;
  updatedAt?: string;
  informational: boolean;
  layers?: Array<{ id: string; label: string }>;
};

export const PLANNING_PROVIDERS: PlanningProvider[] = [
  {
    id: "castilla-y-leon",
    label: "SiuCyL / IDECyL",
    provinces: [
      "avila",
      "burgos",
      "leon",
      "palencia",
      "salamanca",
      "segovia",
      "soria",
      "valladolid",
      "zamora",
    ],
    capabilities: ["wms", "download", "viewer"],
    viewerUrl: "https://idecyl.jcyl.es/siucyl",
    serviceUrl: "https://idecyl.jcyl.es/geoserver/urbanismo/wms",
    informational: true,
    layers: [
      {
        id: "plau_cyl_clasificacion",
        label: "Clasificación del suelo",
      },
      {
        id: "plau_cyl_categorias_desagrupa",
        label: "Categorías del suelo",
      },
      {
        id: "plau_cyl_grado_ejecucion",
        label: "Grado de ejecución",
      },
      { id: "plau_cyl_sectores", label: "Sectores" },
      {
        id: "plau_cyl_instrumentos_ambito",
        label: "Instrumentos de planeamiento",
      },
    ],
  },
  {
    id: "catalunya",
    label: "Mapa urbanístic de Catalunya",
    provinces: ["barcelona", "girona", "lleida", "tarragona"],
    capabilities: ["viewer"],
    viewerUrl:
      "https://territori.gencat.cat/ca/06_territori_i_urbanisme/urbanisme/mapa_urbanistic_de_catalunya/",
    informational: true,
  },
  {
    id: "navarra",
    label: "SITNA · Planeamiento urbanístico",
    provinces: ["navarra"],
    capabilities: ["viewer"],
    viewerUrl: "https://sitna.navarra.es/",
    informational: true,
  },
  {
    id: "bizkaia",
    label: "Open Data Bizkaia · Planeamiento",
    provinces: ["bizkaia", "vizcaya"],
    capabilities: ["download", "viewer"],
    viewerUrl:
      "https://www.opendatabizkaia.eus/es/dataset/planeamiento-urbanistico",
    informational: true,
  },
  {
    id: "murcia",
    label: "IDERM · Planeamiento urbanístico",
    provinces: ["murcia"],
    capabilities: ["viewer"],
    viewerUrl: "https://sitmurcia.carm.es/",
    informational: true,
  },
];

export function getPlanningProviders(province?: string): PlanningProvider[] {
  if (!province) return [];
  const normalized = normalizePlaceName(province);
  return PLANNING_PROVIDERS.filter(({ provinces }) =>
    provinces.includes(normalized),
  );
}

export function getPlanningLinks(province?: string): PlanningLink[] {
  return getPlanningProviders(province).map((provider) => ({
    label: provider.label,
    url: provider.viewerUrl,
  }));
}
