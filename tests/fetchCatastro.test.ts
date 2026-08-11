import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";

import { fetchCatastro } from "../lib/catastro/fetch.ts";

afterEach(() => {
  mock.restoreAll();
});

test("retries transient fetch failures then succeeds", async () => {
  let calls = 0;
  mock.method(globalThis, "fetch", async () => {
    calls += 1;
    if (calls < 3) {
      throw new TypeError("fetch failed");
    }
    return new Response("<ok />", { status: 200 });
  });

  const response = await fetchCatastro("https://example.test/catastro", {
    retries: 3,
    timeoutMs: 1_000,
  });

  assert.equal(response.status, 200);
  assert.equal(calls, 3);
});

test("retries upstream 5xx responses", async () => {
  let calls = 0;
  mock.method(globalThis, "fetch", async () => {
    calls += 1;
    if (calls === 1) {
      return new Response("unavailable", { status: 503 });
    }
    return new Response("<ok />", { status: 200 });
  });

  const response = await fetchCatastro("https://example.test/catastro", {
    retries: 2,
    timeoutMs: 1_000,
  });

  assert.equal(response.status, 200);
  assert.equal(calls, 2);
});

test("does not retry non-transient failures", async () => {
  let calls = 0;
  mock.method(globalThis, "fetch", async () => {
    calls += 1;
    throw new Error("invalid XML payload");
  });

  await assert.rejects(
    () =>
      fetchCatastro("https://example.test/catastro", {
        retries: 3,
        timeoutMs: 1_000,
      }),
    /invalid XML payload/,
  );
  assert.equal(calls, 1);
});
