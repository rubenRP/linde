import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyOfficialEvent,
  enumerateBoeDates,
  extractOfficialEvents,
} from "../lib/boe/events.ts";

test("classifies official property and planning notices", () => {
  assert.equal(
    classifyOfficialEvent("Levantamiento de actas previas a la ocupación"),
    "expropiacion",
  );
  assert.equal(
    classifyOfficialEvent("Aprobación de una modificación puntual del PGOU"),
    "planeamiento",
  );
  assert.equal(
    classifyOfficialEvent("Subasta pública para la enajenación de un inmueble"),
    "otro_oficial",
  );
  assert.equal(classifyOfficialEvent("Nombramiento de funcionarios"), null);
});

test("matches relevant BOE items to municipalities", () => {
  const payload = {
    response: {
      data: {
        sumario: {
          diario: {
            seccion: [
              {
                item: {
                  identificador: "BOE-B-2026-1",
                  titulo:
                    "Anuncio de expropiación de fincas afectadas en San Martín del Río (Teruel).",
                  url_html: "https://www.boe.es/example",
                },
              },
              {
                item: {
                  identificador: "BOE-A-2026-2",
                  titulo: "Nombramiento en San Martín del Río.",
                },
              },
            ],
          },
        },
      },
    },
  };

  const events = extractOfficialEvents(payload, "20260812", [
    "San Martín del Río",
    "León",
  ]);
  assert.equal(events.length, 1);
  assert.equal(events[0].category, "expropiacion");
  assert.deepEqual(events[0].matchedMunicipalities, ["San Martín del Río"]);
  assert.equal(events[0].url, "https://www.boe.es/example");
});

test("enumerates an inclusive BOE date range", () => {
  assert.deepEqual(enumerateBoeDates("20260810", "20260812"), [
    "20260810",
    "20260811",
    "20260812",
  ]);
});
