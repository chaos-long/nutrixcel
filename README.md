# NutriXcel

Web application for screening cooking ingredients and packaged food labels against chronic health conditions, prescription medications, and personal allergies.

Live demo: https://nutrixcel.vercel.app (GitHub Pages mirror: https://chaos-long.github.io/Website-for-meal-planning/)

Instead of prescribing fixed meal plans, users enter the dish they want to cook or the ingredient list from a packaged product. The app separates LLM-based text extraction from a deterministic nutrition rule engine with citations from WHO, ADA, AHA, KDIGO, NKF, ACR, FDA, and the Vietnam National Institute of Nutrition.

## Features

- **Dish ingredient audit (`/`)**: Enter a dish name and serving count to extract ingredients and cooking steps, then classify each item into Block, Caution, or Safe with suggested substitutes.
- **Nutrition estimator and split-cooking guide**: Estimates per-serving sodium, free sugars, potassium, purine, saturated fat, and calories before and after ingredient swaps, and identifies when to separate a portion for family members with dietary restrictions.
- **Drug-food interactions**: Checks ingredients against 6 common chronic medication classes (Statins, Calcium Channel Blockers, Metformin, Warfarin, ACEi/ARB, and Allopurinol).
- **Household profiles and BMI (`/profile`)**: Store multiple family members to evaluate a shared meal together, track allergies, and calculate Asian-cutoff BMI (IDI & WPRO), BMR, and TDEE.
- **Packaged food label scanner (`/scanner`)**: Detects E-number/INS additives (inorganic phosphates E338-E452, purine flavor enhancers E627/E631, hidden sugars such as HFCS and maltodextrin) from pasted text, Open Food Facts barcodes, or label photos.
- **Daily nutrition budget and checkup report (`/diary`)**: Aggregates daily intake against condition-specific ceilings, tracks a 7-day history, and generates a printable checkup summary.
- **Meal tray and grocery list**: Combine up to 4 dishes in one meal to flag cumulative nutrient load and build a filtered grocery list with direct search links (Google Shopping VN, Farmers Market, Organica, Tiki), aisle grouping, Zalo share, and PNG export.
- **Medical references (`/medical-sources`)**: Displays all active blocking/caution rules along with links to their clinical sources.

## Stack

- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS v4, Radix UI (shadcn/ui), Zod
- Vitest

## Local Development

Requires Node.js >= 20.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### AI API Configuration (Optional)

Without an API key, the app runs in Offline Demo mode using a built-in dataset of Vietnamese dishes and sample product labels. To parse arbitrary dishes or run Vision OCR on label photos, copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Also supports `openai` (`OPENAI_API_KEY`) and `openrouter` (`OPENROUTER_API_KEY`). Keys can alternatively be entered in the AI Settings dialog in the UI (stored only in browser local storage).

## Testing and Build

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                  # Dish search and ingredient guardrail
│   ├── scanner/page.tsx          # Additive, barcode, and label scanner
│   ├── diary/page.tsx            # Daily budget and 7-day checkup report
│   ├── profile/page.tsx          # Family profiles, conditions, meds, BMI
│   ├── medical-sources/page.tsx  # Full rule catalog and source citations
│   └── api/
│       ├── analyze-dish/route.ts # Dish parsing (AI/Demo) + guardrail run
│       └── scan-label/route.ts   # Open Food Facts lookup & Vision OCR
├── components/                   # Feature components and UI primitives
├── hooks/                        # Client state for profiles and diary
└── lib/
    ├── medical/                  # Condition rules, drug interactions, additives, meal tray
    ├── nutrition/                # Vietnamese food composition table and estimator
    ├── ai/                       # Prompts, schemas, and multi-provider adapters
    └── shopping/                 # Filtered grocery builder, store links, PNG export
tests/                            # Vitest unit tests
```

## Medical Disclaimer

NutriXcel is intended for dietary screening and educational reference based on public clinical nutrition guidelines. It does not replace medical diagnosis or individualized physician advice.
