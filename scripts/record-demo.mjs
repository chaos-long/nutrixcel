#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "@playwright/test";

const port = process.env.NX_TEST_PORT || "3001";
execFileSync(process.execPath, ["scripts/doctor.mjs"], {
  env: { ...process.env, NX_TEST_PORT: port }, stdio: "inherit",
});
const origin = `http://127.0.0.1:${Number(port)}`;
const scratch = await mkdtemp(join(tmpdir(), "nutrixcel-video-"));
const output = "artifacts/recording";
const size = { width: 1440, height: 1010 };
const browser = await chromium.launch();
const violations = [];
const captions = [];
try {
  const context = await browser.newContext({
    viewport: size, locale: "en-US", reducedMotion: "reduce", serviceWorkers: "block",
    recordVideo: { dir: scratch, size },
  });
  await context.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && !url.pathname.includes("/api/") && req.method() === "GET") return route.continue();
    violations.push(`Unexpected ${req.method()} ${url.pathname}`);
    return route.abort();
  });
  const page = await context.newPage();
  const video = page.video();
  page.on("pageerror", error => violations.push(error.message));
  page.on("response", response => {
    if (!response.ok() && response.status() >= 400) violations.push(String(response.status()));
  });
  await page.addInitScript(() => {
    window.profileAccess = 0;
    for (const key of ["getItem", "setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[key];
      Storage.prototype[key] = function (...args) {
        if (key === "clear" || args[0]?.startsWith("nutrixcel")) window.profileAccess++;
        return Reflect.apply(original, this, args);
      };
    }
  });
  await page.goto(origin + "/demo");
  await page.getByRole("button", { name: "Run local check" }).waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    const strip = document.createElement("div");
    strip.id = "nx-caption";
    strip.setAttribute("aria-hidden", "true");
    strip.style.cssText = "position:fixed;inset:auto 0 0;z-index:9999;display:flex;align-items:center;gap:32px;padding:0 9.2%;height:78px;background:#1b2230;color:white;font-size:20px;font-weight:500;pointer-events:none";
    const marker = document.createElement("span");
    marker.style.cssText = "font-size:15px;font-weight:600;letter-spacing:1px;color:#e9eefc;border-right:1px solid #505965;padding-right:30px;font-variant-numeric:tabular-nums";
    strip.append(marker, document.createElement("span"));
    const cursor = document.createElement("div");
    cursor.style.cssText = "display:none;position:fixed;z-index:9998;width:20px;height:20px;border:3px solid white;box-shadow:0 0 0 6px #2444b83d,0 2px 5px #1b223066;border-radius:50%;background:#2444b8;pointer-events:none;transform:translate(-50%,-50%)";
    document.body.append(strip, cursor);
    window.addEventListener("mousemove", e => {
      cursor.style.display = "block";
      cursor.style.left = e.clientX + "px";
      cursor.style.top = e.clientY + "px";
    });
    window.addEventListener("mousedown", () => { cursor.style.scale = ".7"; });
    window.addEventListener("mouseup", () => { cursor.style.scale = "1"; });
  });
  async function caption(text) {
    captions.push(text);
    await page.evaluate(({ number, text }) => {
      const strip = document.getElementById("nx-caption");
      strip.firstElementChild.textContent = String(number).padStart(2, "0") + " / 09";
      strip.lastElementChild.textContent = text;
      if (strip.lastElementChild.clientHeight > 42) throw new Error("Caption wraps");
    }, { number: captions.length, text });
  }
  // Pauses here determine the caption reading time in the resulting screencast.
  const hold = ms => page.waitForTimeout(ms);
  const button = name => page.getByRole("button", { name, exact: true });
  const egg = page.getByLabel("Include an egg allergy");
  async function moveTo(locator, activate = true) {
    await locator.waitFor();
    const bounds = await locator.boundingBox();
    assert(bounds && bounds.y + bounds.height < size.height - 78);
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, { steps: 30 });
    await hold(350);
    if (activate) await locator.click({ delay: 120 });
  }
  const rest = () => page.mouse.move(1326, 820, { steps: 22 });
  const preview = page.getByRole("list", { name: "Shopping preview" });
  await caption("How much does a shopper need to know about someone’s health?");
  await hold(5800);
  await caption("Start with a Vietnamese family recipe and a fictional profile.");
  await moveTo(page.getByText("High blood pressure", { exact: true }), false);
  await hold(3800);
  await moveTo(button("Run local check"));
  await page.getByText(/flagged 2 of 8/).waitFor();
  await caption("The rules block white sugar and flag fish sauce for review.");
  await rest();
  await hold(6000);
  await moveTo(egg);
  assert(await egg.isChecked());
  await page.getByText(/flagged 3 of 8/).waitFor();
  await caption("Add an egg allergy. The same recipe now has a third warning.");
  await rest();
  await hold(6200);
  await moveTo(button("Preview shopping list"));
  await preview.waitFor();
  assert.equal(await preview.getByRole("listitem").count(), 6);
  await caption("Six items remain. The shopper would see neither eggs nor sugar.");
  await rest();
  await hold(5100);
  await moveTo(button("Inspect data fields"));
  await page.getByText(/Preview fields · name, quantity/).waitFor();
  await caption("The preview contains two fields per item. The profile and warnings stay in this tab.");
  await rest();
  await hold(6600);
  await moveTo(button("Back"));
  await caption("Remove the egg allergy and repeat the check.");
  await moveTo(egg);
  await page.getByText(/flagged 2 of 8/).waitFor();
  await hold(4200);
  await moveTo(button("Preview shopping list"));
  await preview.getByText(/trứng vịt/).waitFor();
  assert.equal(await preview.getByRole("listitem").count(), 7);
  await caption("Eggs return to the list. Even a short list can reveal dietary preferences.");
  await rest();
  await hold(5700);
  await moveTo(button("Reset demo"));
  await button("Run local check").waitFor();
  assert.equal(await egg.isChecked(), false);
  assert.equal(await page.evaluate(() => window.profileAccess), 0);
  assert.deepEqual(violations, []);
  await caption("This demo made no API requests and never opened a saved profile.");
  await rest();
  await hold(5400);
  assert.equal(await page.evaluate(() => window.profileAccess), 0);
  assert.deepEqual(violations, []);
  await context.close();
  await mkdir(output, { recursive: true });
  await video.saveAs(`${output}/nutrixcel-demo.webm`);
  await writeFile(`${output}/captions.txt`, captions.join("\n") + "\n");
  console.log("Recorded 9 captions. Verified 2 → 3 matches, 6 → 7 products, no profile access or API calls.");
} finally {
  await browser.close();
  await rm(scratch, { recursive: true, force: true });
}
