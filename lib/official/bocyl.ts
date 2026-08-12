import { createOfficialEvent } from "./core.ts";
import type { OfficialEvent } from "../types.ts";

type BocylRecord = {
  no_edicion?: string;
  fecha_publicacion?: string;
  titulo?: string;
  enlace_fichero_html?: string;
  enlace_fichero_pdf?: string;
};

export function parseBocylResponse(
  payload: unknown,
  municipalities: string[],
): OfficialEvent[] {
  if (!payload || typeof payload !== "object") return [];
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];

  return (results as BocylRecord[]).flatMap((record, index) => {
    if (!record.titulo || !record.fecha_publicacion) return [];
    const event = createOfficialEvent({
      id: `${record.no_edicion ?? record.fecha_publicacion}:${index}:${record.titulo.slice(0, 30)}`,
      date: record.fecha_publicacion,
      title: record.titulo,
      url:
        record.enlace_fichero_html ??
        record.enlace_fichero_pdf ??
        "https://bocyl.jcyl.es/",
      source: "bocyl",
      municipalities,
    });
    return event ? [event] : [];
  });
}
