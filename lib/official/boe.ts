import { createOfficialEvent } from "./core.ts";
import type { OfficialEvent } from "../types.ts";

type JsonObject = Record<string, unknown>;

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

export function parseBoeSummary(
  payload: unknown,
  date: string,
  municipalities: string[],
): OfficialEvent[] {
  const items: JsonObject[] = [];
  collectItems(payload, items);
  return items.flatMap((item) => {
    const id = stringField(item, "identificador");
    const title = stringField(item, "titulo", "texto");
    if (!id || !title) return [];
    const event = createOfficialEvent({
      id,
      date,
      title,
      url:
        stringField(item, "url_html", "url_pdf") ??
        `https://www.boe.es/buscar/doc.php?id=${encodeURIComponent(id)}`,
      source: "boe",
      municipalities,
    });
    return event ? [event] : [];
  });
}
