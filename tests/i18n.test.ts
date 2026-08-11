import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

interface Catalog {
  [key: string]: string | Catalog;
}

function leafKeys(value: Catalog, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === "string" ? [path] : leafKeys(child, path);
  });
}

function leaves(value: Catalog, prefix = ""): Array<[string, string]> {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === "string" ? [[path, child]] : leaves(child, path);
  });
}

test("Spanish and English catalogs expose the same messages", async () => {
  const [spanish, english] = await Promise.all(
    ["es", "en"].map(async (locale) => {
      const source = await readFile(`messages/${locale}.json`, "utf8");
      return JSON.parse(source) as Catalog;
    }),
  );

  assert.deepEqual(leafKeys(english).sort(), leafKeys(spanish).sort());
});

test("translation messages are not empty", async () => {
  for (const locale of ["es", "en"]) {
    const source = await readFile(`messages/${locale}.json`, "utf8");
    const catalog = JSON.parse(source) as Catalog;

    for (const [key, value] of leaves(catalog)) {
      assert.ok(value.trim(), `${locale}.${key} must not be empty`);
    }
  }
});
