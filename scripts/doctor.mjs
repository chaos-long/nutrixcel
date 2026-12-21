#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const port = Number(process.env.NX_TEST_PORT || 3107);
assert(Number.isInteger(port) && port >= 1024 && port <= 65535, "Invalid NX_TEST_PORT");
const origin = `http://127.0.0.1:${port}`;
async function get(path) {
  const res = await fetch(origin + path, { redirect: "error", signal: AbortSignal.timeout(5000) });
  assert.equal(res.status, 200, `${path} did not load`);
  return res;
}

const id = (await readFile(".next/BUILD_ID", "utf8")).trim();
assert.match(id, /^[a-zA-Z0-9_-]+$/);
const build = `static/${id}/_buildManifest.js`;
const content = await (await get(`/_next/${build}`)).text();
assert.equal(content, await readFile(`.next/${build}`, "utf8"), "Unexpected Next.js build");
const config = await get("/api/analyze-dish");
const status = await config.json();
assert.equal(status.configuredProvider, "demo");
assert.equal(status.hasServerKey, false);
assert.match(config.headers.get("cache-control") ?? "", /no-store/);
assert.match(await (await get("/demo")).text(), /What stays in the kitchen/);
console.log(`NutriXcel ready at ${origin}, build ${id}, demo mode, no AI provider.`);
