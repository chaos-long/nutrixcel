# Verification record

The local development worktree is `nutrixcel-infosec` on branch `feat/private-nutrixcel`, based on `d23b039aed6045556d33ec64f9a4f584e7c9b0d1`. The application is served at `http://127.0.0.1:3001` in demo mode. The original clone and published deployments are separate.

## NutriXcel 2.1 — 21 December 2026

Reviewed production build `yBkEAh8cxa1TgccIOyHrd` in the existing development worktree. The earlier measurements below remain historical.

| Check | Result |
| --- | --- |
| Unit and integration | 215 tests passing |
| Playwright Chromium | 58 tests passing, including local barcode image decoding, consent, English routes, underlying profile preservation and nutrition |
| Localization catalogs | 606 recipe, 225 medical and 18 additive strings mapped |
| Manager tests | 16 tests passing; Codex subagents remain disabled |
| Lint, typecheck and production build | Passed |
| Static export | 7 routes passed |
| Live Gemini | One live dish smoke test passed; 12 out-of-library names exercised through mocked API responses |

The desktop nutrition section from its top to its source disclosure decreased from 644 to 350 CSS px (46%). At 390 px it decreased from 828 to 587 CSS px (29%). Both measurements use the same sample dish and local Chromium. The result still includes the original/adapted comparison, diary logging, per-member reference and source details. The app now supports VI/EN, uses a text wordmark and labels the separate demo Demo.

Barcode image tests decode a real EAN pattern from a generated image, confirm the preview and inspect the lookup payload. Invalid image handling and GTIN checks are covered. Product lookup remains dependent on external catalog availability. AI extraction uses server-side structured JSON, validates the result, and keeps draft confirmation before local evaluation. During the regression run, the server was in demo mode without a live provider. After the owner configured Gemini, one manual smoke test returned HTTP 200 with source mode live_ai and an editable nine-ingredient draft for Cơm gà Hải Nam using gemini-3.5-flash-lite. This demonstrates the live integration; broader accuracy and live quota limits remain unmeasured.

## Reproduced behavior

| Check | Result |
| --- | --- |
| npm ci, Node 22.23.4 and npm 10.9.9 | Passed with the upgraded lockfile |
| ESLint and TypeScript | Passed |
| Unit and integration tests | 186 passing across 15 test files |
| Playwright Chromium | 47 passing, including 7 routes at 6 viewport sizes and an editor at 320 px |
| Static export | All 7 routes under /nutrixcel/ passed without API or third-party requests |
| npm audit | Earlier installation audit reported 0 listed vulnerabilities. It was not repeated for the visual review |
| Codex checks | Subagents disabled, 9 archived role definitions and 8 pinned pstack skills checked |
| Offline supervisor | 16 tests passed including slot reuse, cancellation, skill evidence and stale-build rejection |
| Production instance | Doctor matched the local build and confirmed demo mode with no AI key |

The browser suite uses fictional profiles, consented request mocks, real local production pages and the actual application rule engine. The main mobile sample asserts that both ingredient names and severity labels are fully visible without scrolling, that no POST is sent and that no NutriXcel data was persisted.

## Design evidence

| View | Desktop | Phone |
| --- | --- | --- |
| Home | [1440×900](assets/home-desktop.webp) | [390×844](assets/home-mobile.webp) |
| Sample result | [1440×900](assets/result-desktop.webp) | [390×844](assets/result-mobile.webp) |

The home page pairs a recipe search and serving controls with a live sample. The result screen puts ingredient comparisons before detailed advice. Each warning has one heading. Member names stay attached to their flags, and sources and substitutions are keyboard accessible. A fully unflagged recipe opens its ingredient list by default.

The following numbers are medians of five fresh local Chromium pages per viewport on each build. The sample uses Thịt kho tàu, two servings and the fictional profile. Coordinates are the top of the element in CSS pixels before scrolling. The previous build was `mPKwSJt3b_4bhjqWNouwn` and the reviewed build was `N1hRWmyYUm3GyQ4l3Cya6`.

| Viewport | First recipe | Fish sauce heading | LCP | Select to result focus |
| --- | --- | --- | --- | --- |
| 390×844 | 958 → 643 px | 1,200 → 783 px | 152 → 140 ms | 90.8 → 62.3 ms |
| 1440×900 | 733 → 516 px | 983 → 627 px | 168 → 164 ms | 90.5 → 78.5 ms |

At 390 px the first recipe ended at 703 px and the second warning name ended at 803 px. Both were fully visible. Local font transfer increased from 189,656 to 247,444 bytes, an increase of about 56 KiB. These measurements cover one machine and scenario. They do not measure user comprehension or general field performance. Reproduce them with `NX_TEST_PORT=3001 node scripts/measure-interface.mjs` after starting the local build.

[English demo recording](assets/nutrixcel-demo.webm) is a real browser walkthrough with added captions and cursor indicator, using the fictional profile and original recipe. The recording script verifies the change from 2 to 3 matches and from 6 to 7 grocery products after changing the allergy. The demo makes no API request and does not access NutriXcel profile storage. Re-record against the current local server with `node scripts/record-demo.mjs`.

## Engineering findings and regression coverage

- A slash by itself in an old allergy entry no longer counts as active protection. New invalid input gets an associated inline error. Multi-person findings use matching allergy entries instead of substring matches.
- With both current and legacy data present, the storage switch explains both deletions before the user turns it off. The active tab retains the working profile.
- Temporary drafts survive another tab turning saving off. Confirmed erasure still clears open temporary tabs via the reset channel.
- Changing an ingredient or its quantity invalidates the associated shopping ownership choice. Vietnamese product identity retains accents and duplicate quantities are combined.
- An unlisted recipe receives an editable draft of ingredients explicitly present in its name, or a user-provided list. Unknown quantities in name-derived drafts prevent nutrition logging until corrected.
- Long ingredient names remain readable at 320 px. Keyboard dismissal restores focus and successful confirmation focuses the result.
- Image and dish extraction require confirmation of input and server provider, and upstream errors are sanitized. Tests use synthetic responses and images.
- Development and production builds use separate output directories. The static exporter preserves the server build.

Dependencies were updated to Next 15.5.31, Zod 4.6.7 and Vitest 4.1.12. PostCSS is overridden to 8.5.35 because the Next dependency still specifies an older patch. The updated lockfile was generated with npm 11 after an npm 10 resolution error, then installed successfully using npm 10 with `npm ci`. Dependency audit results are point-in-time.

Sources for the dependency changes include [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), [PostCSS advisory](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) and [Vitest advisory](https://github.com/advisories/GHSA-82fw-gwwq-j7x9).

## Evaluation and limits

The [evaluation methodology and frozen first-pass results](../evaluation/README.md) distinguish development regression examples from the independently authored first-pass allergy set. The original version matched 83/90 rule examples and 50/80 label verdicts. The updated version matches all 90 and 80 of those development cases. The first pass of the separate 105-case allergy set matched 95 cases versus 72 in the baseline. The current regression run matches 105/105 after inspecting and fixing those failures.

These measurements do not establish clinical accuracy. Recipes, nutrient densities and warning rules require independent medical validation. Name recognition has a finite vocabulary. AI and barcode provider behavior in real-world requests remains unmeasured. Public hosting needs separate operational controls. See the [threat model](security.md).

## Working practices

The [Antigravity manager](antigravity.md) delegates application changes to Neon and Helium.
Codex manages scope, verification and the local harness. Codex subagents are disabled.
Only offline manager tests run in CI. The local run report distinguishes model output
from the independent test results and browser evidence.

The eight pstack skills are pinned in `.agents/skills/pstack.lock.json`. [verify-nutrixcel](../.cursor/skills/verify-nutrixcel/SKILL.md) encodes launch, read-only doctor, user journeys, evidence and teardown. The project uses a separate Git worktree and preserves the existing checkout.

Applied principles from poteto-mode include Boundary Discipline (profile data stays in browser state and explicit field projection occurs at sharing), Prove It Works (run actual local production journeys), and Encode Lessons in Structure (model/configuration checks, regression tests and repeatable verification commands).
