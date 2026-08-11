import assert from "node:assert/strict";
import test from "node:test";

import { EMPTY_DATA, mergeOwnerImport } from "../lib/store.ts";
import type { Owner, ParsedExport } from "../lib/types.ts";
import { SAMPLE_NIF, SAMPLE_URBAN_RC } from "./fixtures.ts";

const owner: Owner = { id: "abuela", name: "Abuela", color: "#D85A38" };
const imported: ParsedExport = {
  nif: SAMPLE_NIF,
  warnings: [],
  properties: [
    {
      nif: SAMPLE_NIF,
      nature: "urbano",
      referenciaCatastral: SAMPLE_URBAN_RC,
      direccion: "CL EJEMPLO 1",
      derechoPct: 100,
      superficieConstruidaM2: 127,
      superficieParcelaM2: 62,
      uso: "Industrial",
      valorSuelo: 469.18,
      valorConstruccion: 7814.11,
      valorCatastral: 8283.29,
    },
  ],
};

test("deduplicates imports by owner and reference", () => {
  const first = mergeOwnerImport(EMPTY_DATA, owner, imported);
  const geocoded = {
    ...first,
    properties: [{ ...first.properties[0], lat: 42.57, lng: -6.37 }],
  };
  const second = mergeOwnerImport(geocoded, owner, imported);

  assert.equal(second.owners.length, 1);
  assert.equal(second.properties.length, 1);
  assert.equal(second.properties[0].lat, 42.57);
});

test("keeps the same reference for different owners", () => {
  const first = mergeOwnerImport(EMPTY_DATA, owner, imported);
  const secondOwner: Owner = {
    id: "madre",
    name: "Madre",
    color: "#147D73",
  };
  const second = mergeOwnerImport(first, secondOwner, imported);

  assert.equal(second.properties.length, 2);
  assert.notEqual(second.properties[0].id, second.properties[1].id);
});
