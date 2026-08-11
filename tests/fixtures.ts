import * as XLSX from "xlsx";

/**
 * Synthetic stand-ins for a real Catastro export. The NIF is the canonical
 * Spanish documentation placeholder and the references come from the public
 * Catastro web service manuals, so no personal data lives in the repository.
 */
export const SAMPLE_NIF = "00000000T";
export const SAMPLE_URBAN_RC = "9872023VH5797S0001WX";
export const SAMPLE_RURAL_RC = "3662001TF3136S0001AB";
export const SAMPLE_PARCEL_RC = "3662001TF3136S";

const URBAN_ROWS = [
  [
    SAMPLE_URBAN_RC,
    "CL EJEMPLO 1 MUNICIPIO 00000-PROVINCIA",
    "100,00 % de Propiedad",
    "           127",
    "            62",
    "Residencial",
    "             469,18",
    "           7.814,11",
    "           8.283,29",
  ],
  [
    "9872024VH5797S0001HX",
    "CL EJEMPLO 3 Suelo MUNICIPIO 00000-PROVINCIA",
    "50,00 % de Propiedad",
    null,
    "           692",
    "Suelo sin edif.",
    "           4.421,18",
    "               0,00",
    "           4.421,18",
  ],
];

const RURAL_ROWS = [
  [
    SAMPLE_RURAL_RC,
    "Polígono 1 Parcela 100 PARAJE. MUNICIPIO (PROVINCIA)",
    "100,00 % de Propiedad",
    null,
    "         1.259",
    "Agrario",
    "             145,19",
    null,
    "             145,19",
  ],
];

const HEADERS = [
  "REFERENCIA CATASTRAL",
  "DIRECCIÓN",
  "DERECHO",
  "SUP. CONSTRUIDA (m2)",
  "SUP. PARCELA (m2)",
  "USO",
  "VALOR SUELO (€)",
  "VALOR CONSTRUCCIÓN (€)",
  "VALOR CATASTRAL (€)",
];

function sheet(nature: string, rows: (string | null)[][]) {
  return XLSX.utils.aoa_to_sheet([
    [
      `LISTADO DE INMUEBLES DE NATURALEZA ${nature} PARA EL NIF ${SAMPLE_NIF}. Ámbito de consulta: Nacional`,
    ],
    [],
    HEADERS,
    ...rows,
  ]);
}

/** Builds a workbook laid out exactly like a Sede del Catastro export. */
export function buildCatastroWorkbook(): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet("URBANA", URBAN_ROWS), "URBANO");
  XLSX.utils.book_append_sheet(
    workbook,
    sheet("RÚSTICA", RURAL_ROWS),
    "RÚSTICO",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([
      [
        `LISTADO DE INMUEBLES DE NATURALEZA ESPECIAL PARA EL NIF ${SAMPLE_NIF}.`,
      ],
      [],
      [],
      ["NO HAY DATOS"],
    ]),
    "ESPECIAL",
  );

  return XLSX.write(workbook, {
    type: "array",
    bookType: "xlsx",
  }) as ArrayBuffer;
}

/** Builds the workbook the Catastro returns when the NIF owns nothing. */
export function buildEmptyCatastroWorkbook(): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([["LISTADO DE INMUEBLES"], [], [], ["NO HAY DATOS"]]),
    "URBANO",
  );

  return XLSX.write(workbook, {
    type: "array",
    bookType: "xlsx",
  }) as ArrayBuffer;
}
