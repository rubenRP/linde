import * as XLSX from "xlsx";

import type {
  ParsedExport,
  ParsedProperty,
  PropertyNature,
} from "../types.ts";

const SHEET_NATURE: Record<string, PropertyNature> = {
  URBANO: "urbano",
  "RÚSTICO": "rustico",
  RUSTICO: "rustico",
  ESPECIAL: "especial",
};

const NIF_PATTERN = /\b(?:[XYZ]\d{7}[A-Z]|\d{8}[A-Z])\b/i;

type CellValue = string | number | boolean | Date | null | undefined;
type SheetRow = CellValue[];

export function parseSpanishNumber(value: CellValue): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value == null) return null;

  const normalized = String(value)
    .trim()
    .replace(/\s/g, "")
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  if (!normalized) return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function parseOwnershipPercentage(value: CellValue): number {
  return parseSpanishNumber(value) ?? 0;
}

function normalizeHeader(value: CellValue): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function asText(value: CellValue): string {
  return String(value ?? "").trim();
}

function findHeaderRow(rows: SheetRow[]): number {
  return rows.findIndex((row) =>
    row.some((cell) => normalizeHeader(cell) === "REFERENCIA CATASTRAL"),
  );
}

function headerIndex(headers: CellValue[], name: string): number {
  const normalizedName = normalizeHeader(name);
  return headers.findIndex((header) =>
    normalizeHeader(header).startsWith(normalizedName),
  );
}

function cell(row: SheetRow, headers: CellValue[], name: string): CellValue {
  const index = headerIndex(headers, name);
  return index >= 0 ? row[index] : null;
}

function parseSheet(
  workbook: XLSX.WorkBook,
  sheetName: string,
  nature: PropertyNature,
  nif: string | undefined,
): ParsedProperty[] {
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) return [];

  const rows = XLSX.utils.sheet_to_json<SheetRow>(worksheet, {
    header: 1,
    raw: true,
    defval: null,
  });
  const headerRow = findHeaderRow(rows);
  if (headerRow < 0) return [];

  const headers = rows[headerRow];

  return rows.slice(headerRow + 1).flatMap((row) => {
    const referenciaCatastral = asText(
      cell(row, headers, "REFERENCIA CATASTRAL"),
    ).toUpperCase();

    if (!referenciaCatastral || referenciaCatastral === "NO HAY DATOS") {
      return [];
    }

    return [
      {
        nif,
        nature,
        referenciaCatastral,
        direccion: asText(cell(row, headers, "DIRECCIÓN")),
        derechoPct: parseOwnershipPercentage(cell(row, headers, "DERECHO")),
        superficieConstruidaM2: parseSpanishNumber(
          cell(row, headers, "SUP. CONSTRUIDA"),
        ),
        superficieParcelaM2: parseSpanishNumber(
          cell(row, headers, "SUP. PARCELA"),
        ),
        uso: asText(cell(row, headers, "USO")) || null,
        valorSuelo: parseSpanishNumber(cell(row, headers, "VALOR SUELO")),
        valorConstruccion: parseSpanishNumber(
          cell(row, headers, "VALOR CONSTRUCCIÓN"),
        ),
        valorCatastral: parseSpanishNumber(
          cell(row, headers, "VALOR CATASTRAL"),
        ),
      },
    ];
  });
}

export function parseCatastroExport(data: ArrayBuffer): ParsedExport {
  const workbook = XLSX.read(data, { type: "array", cellDates: true });
  const titleCells = workbook.SheetNames.flatMap((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    return sheet
      ? XLSX.utils
          .sheet_to_json<SheetRow>(sheet, {
            header: 1,
            raw: false,
            defval: null,
          })
          .slice(0, 3)
          .flat()
      : [];
  });
  const nif = titleCells
    .map((value) => asText(value).match(NIF_PATTERN)?.[0]?.toUpperCase())
    .find(Boolean);

  const properties = workbook.SheetNames.flatMap((sheetName) => {
    const nature = SHEET_NATURE[normalizeHeader(sheetName)];
    return nature ? parseSheet(workbook, sheetName, nature, nif) : [];
  });

  const warnings: string[] = [];
  if (!nif) warnings.push("No se encontró un NIF en el título del archivo.");
  if (properties.length === 0) {
    warnings.push("No se encontraron inmuebles en el archivo.");
  }

  return { nif, properties, warnings };
}
