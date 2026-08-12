import assert from "node:assert/strict";
import test from "node:test";

import {
  inspectOfficialCoverage,
  monthlyWindows,
  municipalityCacheKey,
} from "../lib/official/client.ts";

test("splits annual searches into proxy-safe windows", () => {
  const windows = monthlyWindows("20250701", "20260630");
  assert.equal(windows[0].from, "20250701");
  assert.equal(windows.at(-1)?.to, "20260630");
  assert.ok(windows.length >= 12);
  for (const window of windows) {
    const days =
      (new Date(
        `${window.to.slice(0, 4)}-${window.to.slice(4, 6)}-${window.to.slice(6)}T00:00:00Z`,
      ).getTime() -
        new Date(
          `${window.from.slice(0, 4)}-${window.from.slice(4, 6)}-${window.from.slice(6)}T00:00:00Z`,
        ).getTime()) /
        86_400_000 +
      1;
    assert.ok(days <= 31);
  }
});

test("normalizes and orders municipality cache keys", () => {
  assert.equal(
    municipalityCacheKey(["San Andrés", "León"]),
    municipalityCacheKey(["LEON", "san andres"]),
  );
});

test("inspectOfficialCoverage reports empty status without municipalities", async () => {
  const coverage = await inspectOfficialCoverage({
    sources: ["boe"],
    municipalities: [],
    from: "20260801",
    to: "20260812",
  });
  assert.equal(coverage.hasCache, false);
  assert.equal(coverage.isFresh, false);
  assert.equal(coverage.events.length, 0);
});
