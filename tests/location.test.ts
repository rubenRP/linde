import assert from "node:assert/strict";
import test from "node:test";

import {
  extractAdministrativeArea,
  extractLocalPropertySignals,
  normalizePlaceName,
} from "../lib/catastro/location.ts";

test("extracts municipality and province from a Catastro address", () => {
  assert.deepEqual(
    extractAdministrativeArea("CL EJEMPLO 1 MUNICIPIO DEL RÍO (LEÓN)"),
    {
      municipio: "Municipio Del Río",
      provincia: "León",
    },
  );
});

test("prefers the postcode boundary when present", () => {
  assert.deepEqual(
    extractAdministrativeArea("AVDA MAYOR 12 24001 LEÓN (LEÓN)"),
    {
      municipio: "León",
      provincia: "León",
    },
  );
});

test("handles Catastro postcode-province and rural place formats", () => {
  assert.deepEqual(
    extractAdministrativeArea(
      "CL MINA-SA 18 TORRE DEL BIERZO 24317-LEÓN",
    ),
    { municipio: "Torre Del Bierzo", provincia: "León" },
  );
  assert.deepEqual(
    extractAdministrativeArea(
      "Polígono 31 Parcela 424 FERRADALES. TORRE DEL BIERZO (LEÓN)",
    ),
    { municipio: "Torre Del Bierzo", provincia: "León" },
  );
});

test("normalizes accents and punctuation for official matching", () => {
  assert.equal(normalizePlaceName("  San Martín (León) "), "san martin leon");
});

test("extracts rural polygon, parcel and place tokens", () => {
  assert.deepEqual(
    extractLocalPropertySignals(
      "Polígono 31 Parcela 424 FERRADALES. TORRE DEL BIERZO (LEÓN)",
    ),
    {
      poligono: "31",
      parcela: "424",
      paraje: "Ferradales",
    },
  );
});

test("extracts urban street tokens from Catastro labels", () => {
  assert.deepEqual(
    extractLocalPropertySignals(
      "CL HUERTA NUEVA-SA 1 TORRE DEL BIERZO 24317-LEÓN",
    ),
    { via: "Huerta Nueva" },
  );
});
