import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://gpv2j2s64h-arch.github.io";
const env = { FOOTBALL_API_KEY: "test-key" };

function request(path, method = "GET") {
  return new Request("https://worker.test" + path, {
    method,
    headers: { Origin: origin }
  });
}

test("health reports whether the provider key is configured", async () => {
  const response = await worker.fetch(request("/health"), {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", configured: false });
});

test("OPTIONS returns a CORS preflight response", async () => {
  const response = await worker.fetch(request("/api/matches", "OPTIONS"), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("invalid calendar dates are rejected before contacting the provider", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("provider should not be called"); };
  try {
    const response = await worker.fetch(
      request("/api/matches?from=2026-02-31&to=2026-03-01"), env
    );
    assert.equal(response.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("matches route forwards date range and keeps the key server-side", async () => {
  const originalFetch = globalThis.fetch;
  let calledUrl;
  let calledHeaders;
  globalThis.fetch = async (url, options) => {
    calledUrl = String(url);
    calledHeaders = options.headers;
    return new Response(JSON.stringify({ matches: [] }), { status: 200 });
  };
  try {
    const response = await worker.fetch(
      request("/api/matches?from=2026-12-28&to=2026-12-29&competition=PL"), env
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { matches: [] });
    assert.match(calledUrl, /dateFrom=2026-12-28/);
    assert.match(calledUrl, /dateTo=2026-12-29/);
    assert.match(calledUrl, /competitions=PL/);
    assert.equal(calledHeaders["X-Auth-Token"], "test-key");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("provider rate limits are translated to a temporary service error", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("rate limited", { status: 429 });
  try {
    const response = await worker.fetch(request("/api/competitions"), env);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      error: "Football data provider request failed",
      providerStatus: 429
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("unknown routes return 404", async () => {
  const response = await worker.fetch(request("/unknown"), env);
  assert.equal(response.status, 404);
});
