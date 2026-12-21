---
name: verify-nutrixcel
description: Verify the NutriXcel Next.js UI and API on localhost with Chromium when changing recipes, profiles, privacy, scanning, shopping, diary or the English demo.
---

# Verify NutriXcel

## Who runs the checks

The manager runs local commands. A Gemini worker reads the assigned feature recipe,
implements its owned files, and reports one concrete risk and a regression check.
Never delegate or invoke a shell from the worker. The manager checks the actual
patch against browser evidence. Read the [manager recipe](features/manager.md)
for offline tests and the controlled overnight workflow.

## Launch

Use the project worktree with Node 22, a fresh Chromium context and fictional data. Run `npm ci` and `npx playwright install chromium` once on a clean machine. Rebuild after source or configuration changes. No database, API key or sign-in is needed.

```sh
AI_PROVIDER=demo NEXT_TELEMETRY_DISABLED=1 npm run build
NX_EVIDENCE=1 npm run test:e2e -- e2e/local.spec.ts --grep 'món mẫu trên điện thoại'
```

The second command starts the production build at `http://127.0.0.1:3107`, runs Doctor, drives one journey and stops its own server. The readiness message contains `NutriXcel ready` with the address and build ID. Set `NX_TEST_PORT=3117` before that command if the port is busy. Never reuse or stop someone else's server.

## Doctor

[Playwright](../../../playwright.config.ts) refuses an occupied port. Its [global setup](../../../e2e/setup.ts) runs the read-only [doctor](../../../scripts/doctor.mjs). It compares the local build ID and manifest with the served bytes, checks the uncached provider status for demo mode with no configured key and looks for the English demo heading. To diagnose a server you already started on the specified port, run `NX_TEST_PORT=3107 node scripts/doctor.mjs` while it is up. If it fails, check the port and rebuild before driving the app.

## Drive

Start with the [feature map](features/README.md). Follow each affected entry point. Run `NX_EVIDENCE=1 npm run test:e2e` to include all journeys and six viewport sizes. For the mobile dish proof, open `/` at 390×844, use **Dùng hồ sơ mẫu**, then **Thịt kho tàu**. Check focus on `#dish-result` and the **Nguyên liệu bị chặn** heading before scrolling.

Use accessible roles and labels. Drive actual controls. Mock only external service responses at their API boundary and seed only synthetic storage for explicit migration or persistence tests. Run `npm test -- tests/api-privacy.test.ts` for the server-side contracts.

## Evidence

The [browser fixture](../../../e2e/browser.ts) records screenshots and accessibility trees in `artifacts/verification/` when `NX_EVIDENCE=1`. Inspect `recipe-01-home` and `recipe-02-warning` in both formats. Observe POST requests and browser storage as well as the screen. The mobile sample must leave both empty of application data. The demo must avoid profile storage and API requests. Match exported fields against the preview for sharing changes. Report the exact command, build, result, limitations and any failing step. Failure traces in `test-results/` can contain test data.

## Cleanup

Playwright sends SIGTERM to its own server at the end of the run, including after test failures. Stop any separately launched process from its own terminal with Ctrl+C. Check that the test port closed and that all four proof files survived.

```sh
if curl --silent --max-time 2 "http://127.0.0.1:${NX_TEST_PORT:-3107}/" >/dev/null; then exit 1; fi
for step in recipe-01-home recipe-02-warning; do
  test -s "artifacts/verification/$step.png" && test -s "artifacts/verification/$step.aria.txt" || exit 1
done
```

## Helpers

`node scripts/doctor.mjs` checks an active instance. `npm run build:static && npm run test:static` checks the separate GitHub Pages export under `/nutrixcel/`. Keep the feature map in sync with routes, prerequisites and labels. Use `/maintain-verification-skill` if available, or update the affected paths directly and rerun them.
