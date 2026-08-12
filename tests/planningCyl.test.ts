import assert from "node:assert/strict";
import test from "node:test";

import {
  cleanPlanningProperties,
  normalizeFeatureInfo,
} from "../lib/planning/cyl.ts";
import { getPlanningProviders } from "../lib/planning/links.ts";

test("normalizes IDECyL feature info without geometry payloads", () => {
  const findings = normalizeFeatureInfo(
    {
      features: [
        {
          properties: {
            clase: "Suelo urbano",
            categoria: "Consolidado",
            geometry: "large payload",
          },
        },
      ],
    },
    "plau_cyl_clasificacion",
    "Clasificación del suelo",
  );
  assert.equal(findings.length, 1);
  assert.equal(findings[0].values.clase, "Suelo urbano");
  assert.equal("geometry" in findings[0].values, false);
});

test("supports mixed values and rejects malformed properties", () => {
  assert.deepEqual(cleanPlanningProperties(null), {});
  const findings = normalizeFeatureInfo(
    {
      features: [
        { properties: { clase: "Urbano" } },
        { properties: { clase: "Rústico" } },
      ],
    },
    "layer",
    "Layer",
  );
  assert.notEqual(findings[0].values.clase, findings[1].values.clase);
});

test("registers Castilla y León WMS coverage by province", () => {
  const provider = getPlanningProviders("León").find(
    (item) => item.id === "castilla-y-leon",
  );
  assert.ok(provider);
  assert.ok(provider.capabilities.includes("wms"));
  assert.ok(provider.layers?.some((layer) => layer.id === "plau_cyl_sectores"));
});
