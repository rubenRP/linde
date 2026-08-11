import proj4 from "proj4";

export type CatastroCoordinates = {
  lat: number;
  lng: number;
  address?: string;
};

type RawCoordinates = {
  x: number;
  y: number;
  srs: string;
  address?: string;
};

const SRS_DEFINITIONS: Record<string, string> = {
  "EPSG:25829":
    "+proj=utm +zone=29 +ellps=GRS80 +units=m +no_defs +type=crs",
  "EPSG:25830":
    "+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs +type=crs",
  "EPSG:25831":
    "+proj=utm +zone=31 +ellps=GRS80 +units=m +no_defs +type=crs",
  "EPSG:23029":
    "+proj=utm +zone=29 +ellps=intl +towgs84=-87,-98,-121,0,0,0,0 +units=m +no_defs +type=crs",
  "EPSG:23030":
    "+proj=utm +zone=30 +ellps=intl +towgs84=-87,-98,-121,0,0,0,0 +units=m +no_defs +type=crs",
  "EPSG:23031":
    "+proj=utm +zone=31 +ellps=intl +towgs84=-87,-98,-121,0,0,0,0 +units=m +no_defs +type=crs",
  "EPSG:32628":
    "+proj=utm +zone=28 +datum=WGS84 +units=m +no_defs +type=crs",
};

function decodeXml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function readTag(xml: string, tag: string): string | undefined {
  return xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i"))?.[1];
}

export function parseCatastroCoordinatesXml(xml: string): RawCoordinates {
  const errorCount = Number(readTag(xml, "cuerr") ?? "0");
  const x = Number(readTag(xml, "xcen"));
  const y = Number(readTag(xml, "ycen"));
  const srs = readTag(xml, "srs")?.trim().toUpperCase();
  const address = readTag(xml, "ldt");

  if (errorCount > 0 || !Number.isFinite(x) || !Number.isFinite(y) || !srs) {
    const description =
      readTag(xml, "des") ?? "Catastro no devolvió coordenadas para esta finca.";
    throw new Error(decodeXml(description));
  }

  return {
    x,
    y,
    srs,
    address: address ? decodeXml(address.trim()) : undefined,
  };
}

export function toWgs84(raw: RawCoordinates): CatastroCoordinates {
  if (raw.srs === "EPSG:4326" || raw.srs === "EPSG:4258") {
    return { lat: raw.y, lng: raw.x, address: raw.address };
  }

  const definition = SRS_DEFINITIONS[raw.srs];
  if (!definition) {
    throw new Error(`Sistema de coordenadas no compatible: ${raw.srs}`);
  }

  const [lng, lat] = proj4(definition, "EPSG:4326", [raw.x, raw.y]);
  return { lat, lng, address: raw.address };
}
