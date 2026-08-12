import { normalizePlaceName } from "../catastro/location.ts";

export type PlanningLink = {
  label: string;
  url: string;
};

const LINKS: Array<{ provinces: string[]; link: PlanningLink }> = [
  {
    provinces: ["barcelona", "girona", "lleida", "tarragona"],
    link: {
      label: "Mapa urbanístic de Catalunya",
      url: "https://territori.gencat.cat/ca/06_territori_i_urbanisme/urbanisme/mapa_urbanistic_de_catalunya/",
    },
  },
  {
    provinces: ["navarra"],
    link: {
      label: "SITNA · Planeamiento urbanístico",
      url: "https://sitna.navarra.es/",
    },
  },
  {
    provinces: ["bizkaia", "vizcaya"],
    link: {
      label: "Open Data Bizkaia · Planeamiento",
      url: "https://www.opendatabizkaia.eus/es/dataset/planeamiento-urbanistico",
    },
  },
  {
    provinces: ["murcia"],
    link: {
      label: "IDERM · Planeamiento urbanístico",
      url: "https://sitmurcia.carm.es/",
    },
  },
];

export function getPlanningLinks(province?: string): PlanningLink[] {
  if (!province) return [];
  const normalized = normalizePlaceName(province);
  return LINKS.filter(({ provinces }) => provinces.includes(normalized)).map(
    ({ link }) => link,
  );
}
