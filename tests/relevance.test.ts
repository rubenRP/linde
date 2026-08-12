import assert from "node:assert/strict";
import test from "node:test";

import {
  isParcelRelevant,
  scoreOfficialEvents,
} from "../lib/official/relevance.ts";
import type { OfficialEvent, Property } from "../lib/types.ts";

const property: Property = {
  id: "owner:rc",
  ownerId: "owner",
  nature: "rustico",
  referenciaCatastral: "1234567AB1234N0001AB",
  direccion: "Polígono 31 Parcela 424 FERRADALES. TORRE DEL BIERZO (LEÓN)",
  municipio: "Torre Del Bierzo",
  provincia: "León",
  derechoPct: 100,
  superficieConstruidaM2: null,
  superficieParcelaM2: 1200,
  uso: "Agrario",
  valorSuelo: 100,
  valorConstruccion: null,
  valorCatastral: 100,
  lat: 42.59,
  lng: -6.37,
};

function event(partial: Partial<OfficialEvent> & Pick<OfficialEvent, "id" | "title" | "category">): OfficialEvent {
  return {
    date: "20260812",
    url: "https://example.test",
    matchedMunicipalities: ["Torre Del Bierzo"],
    snippet: partial.title,
    source: "bocyl",
    sourceLabel: "BOCYL",
    scope: "autonomico",
    matchLevel: "municipio",
    impactDirection: "incierta",
    ...partial,
  };
}

test("keeps generic municipal planning as weak municipal evidence", () => {
  const scored = scoreOfficialEvents(
    [
      event({
        id: "generic",
        category: "planeamiento",
        title:
          "Aprobación definitiva de la modificación puntual del PGOU de Torre del Bierzo",
      }),
    ],
    [property],
  );
  assert.equal(scored[0].matchLevel, "municipio");
  assert.equal(isParcelRelevant(scored[0]), false);
});

test("upgrades local polygon and place matches to parcel relevance", () => {
  const scored = scoreOfficialEvents(
    [
      event({
        id: "local",
        category: "planeamiento",
        title:
          "Información pública sobre el polígono 31 parcela 424 en Ferradales, Torre del Bierzo",
      }),
    ],
    [property],
  );
  assert.equal(scored[0].matchLevel, "parcela");
  assert.equal(isParcelRelevant(scored[0]), true);
  assert.ok(
    scored[0].matchedEvidence?.some((item) => item.includes("Polígono")),
  );
});

test("treats expropriation language as parcel-relevant", () => {
  const scored = scoreOfficialEvents(
    [
      event({
        id: "expro",
        category: "expropiacion",
        title:
          "Expropiación de fincas afectadas en Torre del Bierzo para la ocupación temporal",
      }),
    ],
    [property],
  );
  assert.equal(scored[0].matchLevel, "parcela");
  assert.ok((scored[0].relevanceScore ?? 0) >= 25);
});
