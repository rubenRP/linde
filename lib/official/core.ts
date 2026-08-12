import { normalizePlaceName } from "../catastro/location.ts";
import type {
  ImpactDirection,
  OfficialEvent,
  OfficialEventCategory,
  OfficialSourceId,
} from "../types.ts";

export const SOURCE_META: Record<
  OfficialSourceId,
  { label: string; scope: OfficialEvent["scope"] }
> = {
  boe: { label: "BOE", scope: "estatal" },
  bocyl: { label: "BOCYL", scope: "autonomico" },
  "bop-leon": { label: "BOP León", scope: "provincial" },
};

const CATEGORY_TERMS: Record<OfficialEventCategory, string[]> = {
  expropiacion: [
    "expropiacion",
    "justiprecio",
    "actas previas",
    "ocupacion temporal",
    "fincas afectadas",
  ],
  planeamiento: [
    "planeamiento",
    "plan general",
    "pgou",
    "normas urbanisticas",
    "modificacion puntual",
    "estudio de detalle",
    "plan parcial",
    "plan especial",
    "proyecto de urbanizacion",
    "ordenacion del territorio",
    "suelo urbanizable",
    "reclasificacion de suelo",
    "sector urbanizable",
  ],
  otro_oficial: [
    "enajenacion",
    "subasta publica",
    "adquisicion de terrenos",
    "deslinde",
    "finca registral",
    "aprovechamiento urbanistico",
  ],
};

export function classifyOfficialEvent(
  title: string,
): OfficialEventCategory | null {
  const normalized = normalizePlaceName(title);
  for (const category of [
    "expropiacion",
    "planeamiento",
    "otro_oficial",
  ] as const) {
    if (CATEGORY_TERMS[category].some((term) => normalized.includes(term))) {
      return category;
    }
  }
  return null;
}

export function inferImpactDirection(
  title: string,
  category: OfficialEventCategory,
): ImpactDirection {
  const normalized = normalizePlaceName(title);
  if (category === "expropiacion") return "adversa";
  if (
    category === "planeamiento" &&
    /aprobacion definitiva|suelo urbanizable|uso residencial/.test(normalized)
  ) {
    return "favorable";
  }
  return "incierta";
}

export function matchedMunicipalities(
  title: string,
  municipalities: string[],
): string[] {
  const normalizedTitle = normalizePlaceName(title);
  return municipalities.filter((municipality) => {
    const normalized = normalizePlaceName(municipality);
    return normalized.length >= 2 && normalizedTitle.includes(normalized);
  });
}

export function createOfficialEvent(input: {
  id: string;
  date: string;
  title: string;
  url: string;
  source: OfficialSourceId;
  municipalities: string[];
}): OfficialEvent | null {
  const category = classifyOfficialEvent(input.title);
  if (!category) return null;
  const matches = matchedMunicipalities(input.title, input.municipalities);
  if (matches.length === 0) return null;
  const meta = SOURCE_META[input.source];
  return {
    id: `${input.source}:${input.id}`,
    date: input.date.replaceAll("-", ""),
    title: input.title,
    url: input.url,
    category,
    matchedMunicipalities: matches,
    snippet:
      input.title.length > 220
        ? `${input.title.slice(0, 217)}…`
        : input.title,
    source: input.source,
    sourceLabel: meta.label,
    scope: meta.scope,
    matchLevel: "municipio",
    impactDirection: inferImpactDirection(input.title, category),
  };
}

export function enumerateDates(from: string, to: string): string[] {
  const parse = (value: string) =>
    new Date(
      Date.UTC(
        Number(value.slice(0, 4)),
        Number(value.slice(4, 6)) - 1,
        Number(value.slice(6, 8)),
      ),
    );
  const dates: string[] = [];
  for (
    let cursor = parse(from);
    cursor <= parse(to);
    cursor = new Date(cursor.getTime() + 86_400_000)
  ) {
    dates.push(cursor.toISOString().slice(0, 10).replaceAll("-", ""));
  }
  return dates;
}

export function dedupeOfficialEvents(events: OfficialEvent[]): OfficialEvent[] {
  return [
    ...new Map(events.map((event) => [event.id, event])).values(),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
