#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { chromium } from "@playwright/test";

const out = resolve("out");
const prefix = (await readFile(resolve(out, ".nutrixcel-static"), "utf8")).trim();
const types = {
  ".html": "text/html; charset=utf-8", ".txt": "text/plain", ".css": "text/css",
  ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png",
};
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (!path.startsWith(prefix + "/")) throw new Error();
    const file = resolve(out, path.slice(prefix.length + 1) + (path.endsWith("/") ? "index.html" : ""));
    if (!file.startsWith(out + sep)) throw new Error();
    const data = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(data);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
let browser;
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  const page = await browser.newPage();
  const violations = [];
  page.on("pageerror", error => violations.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) violations.push(`${response.status()} ${response.url()}`);
  });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || url.pathname.includes("/api/") || route.request().method() !== "GET") {
      violations.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  for (const path of ["", "scanner/", "profile/", "diary/", "medical-sources/", "privacy/", "demo/"]) {
    await page.goto(`${origin}${prefix}/${path}`, { waitUntil: "networkidle" });
    await page.locator("h1:visible").first().waitFor({ timeout: 5000 });
    if (!path) {
      await page.getByRole("button", { name: "Dùng hồ sơ mẫu" }).click();
      await page.getByRole("button", { name: /Thịt kho tàu/ }).click();
      await page.getByRole("heading", { name: /Nguyên liệu bị chặn/ }).waitFor();
      await page.getByRole("link", { name: "Quyền riêng tư", exact: true }).click();
      await page.waitForURL(`${origin}${prefix}/privacy/`);
    }
    if (path === "scanner/") {
      await page.getByLabel("Bảng thành phần").fill("Sữa không đường");
      await page.getByRole("button", { name: "Đánh giá nhãn" }).click();
      await page.getByText("Chưa đủ dữ liệu", { exact: true }).waitFor();
      await page.getByRole("tab", { name: "Mã vạch" }).click();
      assert.equal(await page.getByRole("button", { name: "Xem trước tra mã vạch" }).isEnabled({ timeout: 1500 }).catch(() => false), false);
    }
    if (path === "demo/") {
      await page.getByRole("button", { name: "Run local check" }).click();
      await page.getByRole("button", { name: "Preview shopping list" }).click();
      await page.getByRole("list", { name: "Shopping preview" }).waitFor();
    }
    assert.deepEqual(violations, []);
  }
  console.log(`PASS 7 static routes at ${prefix || "/"} without API requests or third-party resources.`);
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
}
