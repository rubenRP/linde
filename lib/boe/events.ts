import { normalizePlaceName } from "../catastro/location.ts";
import type {
  OfficialEvent,
  OfficialEventCategory,
} from "../types.ts";

type JsonObject = Record<string, unknown>;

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
    "modificacion puntual",
    "estudio de detalle",
    "plan parcial",
    "plan especial",
    "proyecto de urbanizacion",
    "ordenacion del territorio",
    "evaluacion ambiental",
    "impacto ambiental",
  ],
  otro_oficial: [
    "enajenacion",
    "subasta publica",
    "compraventa",
    "adquisicion de terrenos",
    "concesion administrativa",
    "dominio publico",
    "deslinde",
    "finca registral",
    "aprovechamiento urbanistico",
  ],
};

function isObject(value: unknown): value is JsonObject {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function stringField(object: JsonObject, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = object[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
}

function collectItems(value: unknown, items: JsonObject[]): void {
  if (Array.isArray(value)) {
    value.forEach((child) => collectItems(child, items));
    return;
  }
  if (!isObject(value)) return;

  if (
    stringField(value, "identificador") &&
    stringField(value, "titulo", "texto")
  ) {
    items.push(value);
  }
  Object.values(value).forEach((child) => collectItems(child, items));
}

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

export function extractOfficialEvents(
  payload: unknown,
  date: string,
  municipalities: string[],
): OfficialEvent[] {
  const items: JsonObject[] = [];
  collectItems(payload, items);
  const normalizedMunicipalities = municipalities.map((name) => ({
    name,
    normalized: normalizePlaceName(name),
  }));

  return items.flatMap((item) => {
    const title = stringField(item, "titulo", "texto");
    const id = stringField(item, "identificador");
    if (!title || !id) return [];

    const category = classifyOfficialEvent(title);
    if (!category) return [];
    const normalizedTitle = normalizePlaceName(title);
    const matchedMunicipalities = normalizedMunicipalities
      .filter(({ normalized }) => normalized.length >= 2 && normalizedTitle.includes(normalized))
      .map(({ name }) => name);
    if (matchedMunicipalities.length === 0) return [];

    const url =
      stringField(item, "url_html", "url_pdf") ??
      `https://www.boe.es/buscar/doc.php?id=${encodeURIComponent(id)}`;
    return [
      {
        id,
        date,
        title,
        url,
        category,
        matchedMunicipalities,
        snippet: title.length > 220 ? `${title.slice(0, 217)}…` : title,
      },
    ];
  });
}

export function enumerateBoeDates(from: string, to: string): string[] {
  const parse = (value: string) =>
    new Date(
      Date.UTC(
        Number(value.slice(0, 4)),
        Number(value.slice(4, 6)) - 1,
        Number(value.slice(6, 8)),
      ),
    );
  const start = parse(from);
  const finish = parse(to);
  const dates: string[] = [];
  for (
    let cursor = start;
    cursor <= finish;
    cursor = new Date(cursor.getTime() + 86_400_000)
  ) {
    dates.push(cursor.toISOString().slice(0, 10).replaceAll("-", ""));
  }
  return dates;
}
