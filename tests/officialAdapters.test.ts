import assert from "node:assert/strict";
import test from "node:test";

import { parseBocylResponse } from "../lib/official/bocyl.ts";
import { parseBopLeonHtml } from "../lib/official/bopLeon.ts";
import {
  dedupeOfficialEvents,
  SOURCE_META,
} from "../lib/official/core.ts";

test("normalizes BOCYL records with source and municipal evidence", () => {
  const events = parseBocylResponse(
    {
      results: [
        {
          no_edicion: "151",
          fecha_publicacion: "2026-08-12",
          titulo:
            "Aprobación definitiva de la modificación puntual del PGOU de León",
          enlace_fichero_html: "https://bocyl.jcyl.es/example",
        },
      ],
    },
    ["León"],
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].source, "bocyl");
  assert.equal(events[0].scope, "autonomico");
  assert.equal(events[0].matchLevel, "municipio");
});

test("extracts relevant links from BOP León HTML", () => {
  const html = `
    <a href="/documents/1.pdf">Nombramiento de personal</a>
    <a href="/documents/2.pdf">Expropiación de fincas afectadas en Ponferrada</a>
  `;
  const events = parseBopLeonHtml(html, "20260812", ["Ponferrada"]);
  assert.equal(events.length, 1);
  assert.equal(events[0].sourceLabel, "BOP León");
  assert.match(events[0].url, /^https:\/\/bop\.dipuleon\.es/);
});

test("deduplicates merged source results", () => {
  const event = {
    id: "boe:1",
    date: "20260812",
    title: "Expropiación en León",
    url: "https://www.boe.es/1",
    category: "expropiacion" as const,
    matchedMunicipalities: ["León"],
    snippet: "Expropiación en León",
    source: "boe" as const,
    sourceLabel: SOURCE_META.boe.label,
    scope: SOURCE_META.boe.scope,
    matchLevel: "municipio" as const,
    impactDirection: "adversa" as const,
  };
  assert.equal(dedupeOfficialEvents([event, event]).length, 1);
});
