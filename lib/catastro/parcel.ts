import proj4 from "proj4";

import type { ParcelGeometry } from "../types.ts";

type Point = [number, number];

const ETRS89_UTM_30 =
  "+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs +type=crs";

function readTag(xml: string, tag: string): string | undefined {
  return xml.match(
    new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, "i"),
  )?.[1];
}

function parsePosLists(fragment: string): Point[][] {
  return [...fragment.matchAll(/<gml:posList[^>]*>([\s\S]*?)<\/gml:posList>/gi)]
    .map((match) =>
      match[1]
        .trim()
        .split(/\s+/)
        .map(Number),
    )
    .map((values) => {
      const points: Point[] = [];
      for (let index = 0; index < values.length; index += 2) {
        if (Number.isFinite(values[index]) && Number.isFinite(values[index + 1])) {
          points.push([values[index], values[index + 1]]);
        }
      }
      return points;
    })
    .filter((ring) => ring.length >= 4);
}

function ringArea(points: Point[]): number {
  let area = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    area +=
      points[index][0] * points[index + 1][1] -
      points[index + 1][0] * points[index][1];
  }
  return Math.abs(area / 2);
}

function edgeLengths(points: Point[]): number[] {
  const lengths: number[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[index + 1];
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length >= 0.05) lengths.push(length);
  }
  return lengths;
}

export function parseParcelGml(xml: string): ParcelGeometry {
  const returned = Number(xml.match(/numberReturned="(\d+)"/i)?.[1] ?? "0");
  if (returned === 0) {
    const message = readTag(xml, "ExceptionText");
    throw new Error(message ?? "Catastro no encontró la geometría de la parcela.");
  }

  const reference = readTag(xml, "nationalCadastralReference")?.trim();
  if (!reference) {
    throw new Error("La respuesta de Catastro no incluye la referencia catastral.");
  }

  const surfaceFragments = [
    ...xml.matchAll(
      /<gml:surfaceMember[^>]*>([\s\S]*?)<\/gml:surfaceMember>/gi,
    ),
  ].map((match) => match[1]);
  const projectedPolygons = (surfaceFragments.length > 0
    ? surfaceFragments
    : [xml]
  )
    .map(parsePosLists)
    .filter((polygon) => polygon.length > 0);

  if (projectedPolygons.length === 0) {
    throw new Error("Catastro no devolvió un contorno válido para la parcela.");
  }

  const allEdges = projectedPolygons.flatMap((polygon) =>
    polygon.flatMap(edgeLengths),
  );
  const calculatedAreaM2 = projectedPolygons.reduce((total, polygon) => {
    const [exterior, ...holes] = polygon;
    return total + ringArea(exterior) - holes.reduce((sum, ring) => sum + ringArea(ring), 0);
  }, 0);
  const polygons = projectedPolygons.map((polygon) =>
    polygon.map((ring) =>
      ring.map(([x, y]) => {
        const [lng, lat] = proj4(ETRS89_UTM_30, "EPSG:4326", [x, y]);
        return [lat, lng] as [number, number];
      }),
    ),
  );

  return {
    referenciaCatastral: reference,
    polygons,
    officialAreaM2: Number(readTag(xml, "areaValue")) || null,
    calculatedAreaM2,
    perimeterM: allEdges.reduce((sum, length) => sum + length, 0),
    edgeLengthsM: allEdges,
  };
}
