# NutriXcel threat model

A household should be able to check a dish without transmitting a health profile. A live lookup should send only the food input the user approved. Sharing a result is a separate decision.

At revision `d23b039`, a dish POST could include conditions, medications and allergies, and the browser saved the v3 profile automatically. The current [client](../src/lib/client-api.ts) sends food fields and confirmation. The [profile hook](../src/hooks/use-health-profile.tsx) keeps new profiles in memory until the user opts in.

This review assumes an intact browser and a trusted build. Its scope is application code. Deployment controls and legal compliance require separate assessment.

## Data flow and trust boundaries

```mermaid
flowchart TD
    U["Household member"] -->|"Dish, label, profile"| B["Browser memory and local rules"]
    D["English demo"] -->|"Fictional data only"| F["Isolated demo state"]
    B <-->|"B1 · Opt-in profile and diary"| S[("Browser storage")]
    B -->|"B2 · Status check or confirmed food input"| A["NutriXcel API"]
    A -->|"B3 · Dish fields or re-encoded JPEG"| P["Configured AI provider"]
    A -->|"B3 · Barcode in product URL"| O["Open Food Facts"]
    P -->|"Untrusted extraction"| A
    O -->|"Untrusted product data"| A
    A -->|"Status, validated data or error"| B
    B -->|"B4 · Ingredient search term"| R["Store or search engine"]
    B -->|"B4 · Previewed groceries"| G["Clipboard, PNG or share target"]
    B -->|"B4 · Diary report"| H["Printer or PDF"]
```

- **B1, temporary to persistent state.** The [profile store](../src/lib/privacy/profile-storage.ts) validates saved data and rebuilds combined restrictions from selected members. A path such as `/nutrixcel` cannot isolate [same-origin browser storage](https://html.spec.whatwg.org/multipage/webstorage.html). The [app shell](../src/components/layout/Navbar.tsx) keeps `/demo` outside the personal profile provider. This is application separation within one origin.
- **B2, browser to server.** The [home page](../src/app/page.tsx) searches the bundled recipes. If there is no exact recipe, [name recognition](../src/lib/ai/dish-name-ingredients.ts) and [list import](../src/lib/ai/ingredient-list.ts) prepare an editable draft locally. The [scanner](../src/app/scanner/page.tsx) can evaluate pasted text locally. A status GET reports provider, model and key availability. The [dish preview](../src/components/analyzer/DishConsent.tsx) and scanner ask before each submission. [GitHub Pages](../.github/workflows/deploy-pages.yml) omits API routes and disables live requests. Hosting still involves ordinary page and asset requests.
- **B3, server to third party.** [Provider adapters](../src/lib/ai/providers.ts) use fixed HTTPS destinations and reject redirects. For both AI actions, the browser names the approved provider in `X-NutriXcel-Provider`. The server compares it to its configuration and rejects a mismatch with HTTP 409 before making a provider call. This check binds the provider name. Model changes and OpenRouter routing remain outside this check. The server receives original image bytes, then [re-encodes them](../src/app/api/scan-label/route.ts) using [Sharp's default metadata removal](https://sharp.pixelplumbing.com/api-output/). OpenRouter can involve [another model provider](https://openrouter.ai/docs/guides/privacy/provider-logging). The browser applies the [health rules](../src/lib/medical/guardrail-engine.ts) after extraction.
- **B4, user-directed disclosure.** The [shopping preview](../src/components/shopping/ShoppingListPanel.tsx) shows the names and quantities that will be shared. Store links use the item's search term independently. The [diary printout](../src/app/diary/page.tsx) contains only daily nutrient totals for the last 7 days, without member names or health details, but can still reveal eating habits.

## Actors, assets and allowed actions

The app has no account system. People sharing a browser profile can view and edit one another's records.

| Actor | Asset | Intended access |
| --- | --- | --- |
| Person using the browser | Household details, biometrics, recent dishes and diary | Select members, edit, opt into persistence, erase, confirm a lookup or export. Member IDs select records within a shared profile. Removing a member also removes that member’s meal logs. |
| Demo visitor | Fictional examples | Try the demo without loading personal state, saving edits or submitting lookups. |
| Server operator | Provider configuration, credential and spending quota | Enable a provider and select the model on the server. The UI can read availability. |
| API handler | Reviewed food fields and transient provider output | Validate, route the minimum input, parse the response and return extracted food data. |
| Provider or product database | Dish prompt, re-encoded image or barcode | Supply recipe or label data. The request contract gives no access to the profile store. |
| Store, file recipient or sharing app | Search term, grocery list or diary report | Receive the chosen output. Subsequent handling is outside NutriXcel's control. |

## STRIDE review

The categories follow [Microsoft's STRIDE model](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats).

| Threat | Failure at a boundary | Current control | Residual risk |
| --- | --- | --- | --- |
| Spoofing | An unrelated site initiates a paid request at B2. | [Header checks](../src/lib/server/api.ts) reject cross-site Fetch Metadata and a nonmatching Origin when supplied. | [Browser context headers](https://www.w3.org/TR/fetch-metadata/) cannot authenticate a person. Origin and Fetch Metadata may be absent. A loopback alias is accepted only for the corresponding Host and port. |
| Tampering | A modified profile or provider result changes a warning at B1 or B3. | Validate stored members and [extraction fields](../src/lib/ai/schemas.ts), reject inconsistent serving counts, and let the user review ingredients. | Valid-looking inputs may still be wrong. A local user can edit records. |
| Repudiation | Someone disputes a lookup or export at B2 or B4. | Show the recipient and input before sending. Require a separate affirmative action for each lookup or export. | A consent flag cannot prove identity or intent. There is no durable, attributable consent receipt. |
| Information disclosure | A request, log or copied list reveals a condition at B2–B4. | Exclude profile fields, reject unexpected request keys, suppress raw upstream errors and [limit shared fields](../src/lib/shopping/supermarket-links.ts). | Notes, image pixels and shopping terms can reveal sensitive details. A saved profile is readable by [same-origin scripts or local users](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html). |
| Denial of service | Expensive image processing or provider calls exhaust capacity at B2–B3. | Bound streamed bodies, decoded pixels, concurrency, request frequency and upstream time. | Shared process quotas can block legitimate users. They reset on restart and scale separately across instances. |
| Elevation of privilege | A caller tries to control the server's provider privileges at B2. | Reject client AI configuration headers, use server credentials and constrain outbound destinations. | Anyone able to submit a valid public request can consume the configured service budget. No per-user authorization exists. |

## Limits enforced in code

| Path | Bounds and behavior |
| --- | --- |
| [Dish POST](../src/app/api/analyze-dish/route.ts) | 8,192-byte JSON body. Dish name length 2–120, 1–12 whole servings, optional notes up to 300 characters. A live call needs `consent: true` and an enabled provider with a matching confirmation header. Without consent the API can only try an exact bundled match. |
| [Label POST](../src/app/api/scan-label/route.ts) | 5,594,456-byte JSON body including base64 overhead. Both modes require `consent: true`. Accept 8–14 barcode digits or a JPEG, PNG or WebP image. Check actual format, one page, at most 4 MiB decoded file bytes and 12,000,000 pixels. Fit the outgoing JPEG within 2,048 × 2,048 and 4 MiB. |
| [Rate and concurrency](../src/lib/server/api.ts) | Each route has a separate rolling 20-request budget per 60 seconds per process. Dish analysis counts only live requests, with 3 concurrent. Label scans count after header checks, before parsing, with 2 concurrent across both modes. A local quota rejection returns HTTP 429 with a 60-second retry hint. |
| External data | Upstream JSON up to 512 KiB. A body read has a 10-second deadline. Barcode requests have a 10-second timeout and AI requests 30 seconds per attempt. Gemini dish analysis may retry once on HTTP 400. These are separate limits, so one user action can take longer or incur multiple calls. |
| Returned content | At most 100 ingredients and 50 steps per dish. Product name up to 500 characters and ingredients text up to 16,000. Schema checks cannot establish nutritional accuracy. |

The [Next.js response headers](../next.config.ts) disable framing, MIME sniffing, camera, microphone and geolocation access. The content security policy restricts resource origins but still permits inline scripts and styles. Scripts running on this origin can access saved data. The static export depends on its host for headers.

The API has no shared application cache for live dish results. Responses carry [`Cache-Control: no-store`](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.5). Hosting logs, provider retention and recipient copies need separate review. For a public server, review [resource budgets](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/) across instances and verify what the host records before enabling paid calls.

## Reproduce the checks

Run from the project root with installed dependencies. The API tests substitute fake provider credentials and mock outbound requests.

```sh
npm test -- tests/api-privacy.test.ts tests/privacy-storage.test.ts tests/privacy-sharing.test.ts
```

- [API tests](../tests/api-privacy.test.ts) cover consent, rejected fields, generic errors, time and byte limits, and a generated image with synthetic EXIF data.
- [Storage tests](../tests/privacy-storage.test.ts) cover migration, credential removal, invalid records and partial deletion.
- [Sharing tests](../tests/privacy-sharing.test.ts) compare preview fields, text and canvas labels using fictional groceries.

These checks exercise application logic. They cannot verify production logging, live provider policies or clinical outcomes. See [user privacy controls](privacy.md) and the [engineering vocabulary](engineering-vocabulary.md).
