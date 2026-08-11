import assert from "node:assert/strict";
import test from "node:test";

import {
  parseCatastroExport,
  parseOwnershipPercentage,
  parseSpanishNumber,
} from "../lib/catastro/parseExport.ts";
import {
  buildCatastroWorkbook,
  buildEmptyCatastroWorkbook,
  SAMPLE_NIF,
  SAMPLE_URBAN_RC,
} from "./fixtures.ts";

test("parses Spanish-formatted values", () => {
  assert.equal(parseSpanishNumber("         1.259"), 1259);
  assert.equal(parseSpanishNumber("          35.347,33"), 35347.33);
  assert.equal(parseSpanishNumber(null), null);
  assert.equal(parseOwnershipPercentage("50,00 % de Propiedad"), 50);
});

test("parses a Catastro workbook across its sheets", () => {
  const result = parseCatastroExport(buildCatastroWorkbook());

  assert.equal(result.nif, SAMPLE_NIF);
  assert.equal(result.properties.length, 3);
  assert.equal(
    result.properties.filter((property) => property.nature === "urbano").length,
    2,
  );
  assert.equal(
    result.properties.filter((property) => property.nature === "rustico")
      .length,
    1,
  );
  assert.equal(result.warnings.length, 0);
});

test("normalizes every column of an urban row", () => {
  const [first] = parseCatastroExport(buildCatastroWorkbook()).properties;

  assert.equal(first.referenciaCatastral, SAMPLE_URBAN_RC);
  assert.equal(first.derechoPct, 100);
  assert.equal(first.superficieConstruidaM2, 127);
  assert.equal(first.superficieParcelaM2, 62);
  assert.equal(first.uso, "Residencial");
  assert.equal(first.valorSuelo, 469.18);
  assert.equal(first.valorCatastral, 8283.29);
});

test("ignores sheets without properties", () => {
  const properties = parseCatastroExport(buildCatastroWorkbook()).properties;

  assert.ok(
    properties.every((property) => property.nature !== "especial"),
    "the ESPECIAL sheet only contains a 'NO HAY DATOS' marker",
  );
});

test("reports a workbook that holds no properties", () => {
  const result = parseCatastroExport(buildEmptyCatastroWorkbook());

  assert.equal(result.properties.length, 0);
  assert.ok(result.warnings.length > 0);
});
