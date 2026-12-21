# NutriXcel

A privacy-aware Vietnamese meal checker. NutriXcel helps households review recipe ingredients and packaged food labels against selected health conditions, medications and allergies.

![NutriXcel meal checker](docs/assets/home-desktop.webp)

## Try it on your computer

Use Node.js 22 and npm. A fresh installation needs no credentials.

```sh
npm ci
npm run build
npm run start:local
```

Open [the Vietnamese application](http://127.0.0.1:3001) or the [English interactive demo](http://127.0.0.1:3001/demo). The local start command binds to 127.0.0.1 on port 3001. For development, `npm run dev -- --port 3001` uses a separate build directory. Stop the running server before starting another on its port.

### Explore the features

| Page | What to try |
| --- | --- |
| Meal checker | Choose a fictional profile and a sample recipe, or search by dish name in Vietnamese or English. Review flagged ingredients, substitutions and estimated nutrition. Combine up to four dishes and preview a grocery list. |
| Unlisted recipe | Search “Gà xào sả ớt” and confirm its locally recognized ingredients. Add quantities and missing items. For other recipes, paste your own ingredient list or use optional AI extraction. |
| Label scanner | Read an EAN/UPC barcode from a photo locally in the browser, confirm the code for product lookup, or paste ingredients and nutrition values. Label OCR asks for approval of the image and recipient. |
| Household profile | Choose conditions, medication groups and allergies for household members. Enable storage only on a private device. |
| Diary | Record portions, compare daily nutrient estimates with illustrative references, and print seven days of totals. |
| English demo | Change a fictional egg allergy, inspect rule matches, and see the exact grocery fields that could be shared. |

[Watch the one-minute interactive demo recording](docs/assets/nutrixcel-demo.webm).

## Architecture

- Next.js 15, React, TypeScript, Tailwind CSS, Radix UI and local fonts.
- Browser-side recipe matching, ingredient drafting, rule evaluation and estimates.
- Separate opt-in browser persistence and explicit approval for network lookups.
- Strict request schemas, provider-bound consent, bounded input and upstream responses, server-side keys and metadata removal before OCR forwarding.
- Explicit grocery projection to product name and quantity. API extraction results are untrusted until reviewed by the user.

[Threat model](docs/security.md) · [Privacy controls](docs/privacy.md) · [Engineering vocabulary](docs/engineering-vocabulary.md)

## Optional AI extraction

Use the VI / EN control to switch the application language. The default provider is `demo`. The local library includes 20 curated dishes and beverages. New dish names can suggest explicitly named ingredients, and any recipe can be entered or pasted for review. A name alone may leave out ingredients and quantities.

To enable a third-party recipe or image extraction service, configure `AI_PROVIDER` and its corresponding server-side key and model in a private `.env.local`, using [the example](.env.example). Restart the server. The app supports Gemini, OpenAI and OpenRouter. Keep credentials in the server environment. For a dish outside the local library, the enabled Gemini provider offers an editable ingredient draft. Every live extraction requires a preview and confirmation. The server-side Gemini API requires a separately configured key; the Antigravity login used for development does not supply application credentials. The server also verifies the selected provider name. Barcode lookup uses Open Food Facts independently.

## Reproduce the evidence

The [local manager](docs/antigravity.md) is optional for development. Its tests run offline. Running the web app and reproducing the checks below requires no Antigravity account.

```sh
python3 scripts/check_pstack.py
python3 scripts/check_agent_models.py
python3 scripts/test_antigravity.py
node scripts/check-localization.mjs
npm run lint
npm run typecheck
npm test
npm run evaluate
npm run build
npx playwright install chromium
npm run test:e2e
npm run build:static
npm run test:static
```

The comparison runner requires the original Git history. The static export lives in `out/` and works under `/nutrixcel/` without the API routes. The browser suite uses Chromium, simulated provider responses and fictional profiles. The project-local [verification skill](.cursor/skills/verify-nutrixcel/SKILL.md) describes the journeys and evidence.

See the [screening evaluation](evaluation/README.md) and [verification record](docs/verification.md) for measured results and limitations.

NutriXcel is an educational prototype. Ingredient names and recipe templates cannot establish the safety of a food. The rule thresholds, approximations and clinical advice require qualified review before medical use. The app shares access to saved data within a browser origin and has no account authentication. Local hosting is the supported demonstration environment.
