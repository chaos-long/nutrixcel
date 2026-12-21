# NutriXcel screening evaluation

This offline regression check compares how two versions of the application process the same Vietnamese inputs. The results describe only these synthetic examples. They cannot establish clinical safety, accuracy on unseen labels, OCR quality or live AI performance.

## Reproduce

From the project root, use Node.js with the project's locked dependencies already installed and a Git history containing `d23b039aed6045556d33ec64f9a4f584e7c9b0d1`.

```sh
node evaluation/compare.mjs
npm test -- tests/accuracy.test.ts tests/label-scanner.test.ts tests/nutrition-estimator.test.ts
```

The runner reads a fixed list of source files from that commit using `git show` and from the current working tree. It compiles each copy in its own temporary directory using the same local TypeScript compiler, dependencies, [cases](cases.ts) and [scorer](measure.ts). It prints JSON with counts and failing inputs, then removes the temporary files. It never switches branches, loads provider credentials or sends a request.

## Inputs and scoring

The 170 distinct screening inputs comprise 90 individual ingredients and 80 label texts. Each has a manually assigned expected screening result. The targets describe the application’s screening policy and use simplified profiles. The labels also have 136 manually marked ingredient or additive mentions. Examples cover the seven condition filters, six medication filters, allergies, homographs, spelling variants, absence claims and incomplete inputs. No application sample recipes, product records or patient histories were used as fixtures.

The initial 130 cases informed the implementation. A follow-up set of 40 exposed additional issues, including an unaccented egg name and a mushroom mistaken for chicken. Those cases informed subsequent fixes too. Both sets are development data from the same author. No clinician adjudicated these targets. A separate first-pass experiment appears below. The JSON reports `initial`, `followUp` and their union `all`. Do not add those three counts together.

| Task | Positive unit | Abstention |
| --- | --- | --- |
| Rules | One pre-segmented ingredient rated blocked or caution, with no AI risk tags | The ingredient API always returns a severity |
| Parsing | One exact printed mention in the label scanner's token list | No usable mentions |
| Label alerts | One raw label rated avoid or caution | Explicit insufficient data verdict |
| Scripted responses | One exact ingredient name surviving the dish response schema | Rejected response |

Mention and name matching ignores order and counts duplicates. A merged pair produces one extra prediction and two missed mentions. Binary alerts combine both warning levels. Exact-case counts separately require the expected severity, verdict or complete multiset. Missing a positive through abstention still counts as a false negative. A required abstention answered with no alert fails the exact-verdict check. No cases are excluded.

Precision = TP / (TP + FP), recall = TP / (TP + FN), F1 = 2TP / (2TP + FP + FN), and miss rate = FN / (TP + FN). Ratios use pooled counts per task. Undefined ratios are printed as null.

## Measured results

The table shows the union of the initial and follow-up sets. Parsing and label alerts reuse the same 80 texts.

| Task | Version | TP / FP / FN | Precision | Recall | F1 | Miss rate | Abstentions | Exact cases |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rules | d23b039 | 47 / 2 / 5 | 95.92% | 90.38% | 93.07% | 9.62% | 0 | 83/90 |
| Rules | Working tree | 52 / 0 / 0 | 100% | 100% | 100% | 0% | 0 | 90/90 |
| Parsing | d23b039 | 118 / 44 / 18 | 72.84% | 86.76% | 79.19% | 13.24% | 1 | 43/80 |
| Parsing | Working tree | 136 / 0 / 0 | 100% | 100% | 100% | 0% | 14 | 80/80 |
| Label alerts | d23b039 | 31 / 2 / 12 | 93.94% | 72.09% | 81.58% | 27.91% | 0 | 50/80 |
| Label alerts | Working tree | 43 / 0 / 0 | 100% | 100% | 100% | 0% | 17 | 80/80 |

The exact-case results for the two development subsets are shown below to distinguish the initial examples from the follow-up examples. The alert and parsing columns refer to the same label texts.

| Subset | Version | Ingredient severity | Label parsing | Label verdict |
| --- | --- | ---: | ---: | ---: |
| Initial (130 cases) | d23b039 | 66/70 | 35/60 | 37/60 |
| Initial (130 cases) | Working tree | 70/70 | 60/60 | 60/60 |
| Follow-up (40 cases) | d23b039 | 17/20 | 8/20 | 13/20 |
| Follow-up (40 cases) | Working tree | 20/20 | 20/20 | 20/20 |

On the follow-up ingredient cases, the baseline missed the egg allergy in “Trung ga ta luoc” and the peanut allergy in “Kẹo đậu phụng giòn,” and falsely flagged “Nấm đùi gà chiên” for a chicken allergy. All three now match the assigned severity. Earlier development changes had already addressed some of these issues. This comparison measures only the fixed Git baseline and the current working tree, so it cannot quantify improvements between intermediate edits.

The baseline abstained on 0 of 17 required cases. The working tree abstained on all 17, with no unexpected abstentions. Fourteen lacked usable ingredient text and three lacked an active criterion. The two previously merged spans, “Siro táo / nước ép nho” and “nấm đông cô và gừng,” now split into separate mentions after adding general separators for affirmative lists. The scanner retains the scope of absence and possible-presence claims and keeps abbreviations or incomplete phrases together. The new regression tests also exercise different ingredient names. Ambiguous conjunctions, shorthand, compound names and complex claims can still require manual interpretation. A correct alert does not establish that every ingredient was identified.

The six **scripted responses** are a separate check. The manually supplied responses deliberately omit, add or swap names and include one empty response. Both versions yielded 10 TP, 2 FP, 4 FN, precision 83.33%, recall 71.43%, F1 76.92%, miss rate 28.57%, one abstention and 2/6 exact cases. These numbers measure the scripted inputs after schema validation. No provider generated the outputs.

## Separate allergy-label experiment

A second QA agent wrote [105 synthetic labels](blind.json) from the input contract without viewing implementation, prior fixtures or scores. The file was frozen before scoring. SHA-256 is `2ae78c2019e14c61fab3110cff30521250d2ed23cc67a719a0d5e2b88049ca0b`. The 50 positives, 45 controls and 10 unknown labels exercise ten named allergens. Four blank or placeholder inputs also occur in the development set after trimming and case folding. All rows remain in the denominator. This is an independently authored software exercise with synthetic targets.

For each label the scorer looks for an allergy finding, an explicit abstention, or neither. The fixture value `clear` means only that no allergy finding is expected. No nutrition values or other criteria are supplied. Results count true and false alerts and missed alerts. A wrong abstention also fails the three-way exact match.

| Version | TP / FP / FN | Precision | Recall | F1 | Miss rate | Correct abstentions | Exact |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| d23b039 | 36 / 9 / 14 | 80% | 72% | 75.79% | 28% | 0/10 | 72/105 |
| First pass before seeing failures | 45 / 2 / 5 | 95.74% | 90% | 92.78% | 10% | 7/10 | 95/105 |
| After review, now regression data | 50 / 0 / 0 | 100% | 100% | 100% | 0% | 10/10 | 105/105 |

The [first-pass output](first-pass.json) preserves counts, row numbers and source hashes at first measurement. The comparison script reruns the baseline and current files. It cannot recreate an intermediate uncommitted state from the hashes alone. The first pass missed terms such as unaccented fish names and wheat flour, discarded a later parenthesized ingredient after a negation, and mistook [lạc tiên](https://bvdkla.longan.gov.vn/lac-tien-vi-thuoc-an-than-chua-mat-ngu/) for peanut. Subsequent changes addressed vocabulary, sentence boundaries and missing-data markers. After reviewing these failures, the set no longer estimates performance on unseen inputs. Future validation needs independently sourced labels, expert review and predeclared scoring.

## Reference data and limits

The estimator uses these USDA FoodData Central SR Legacy values per 100 g. The links open the underlying nutrient records.

| Food | Energy (kcal) | Sodium (mg) | Potassium (mg) | Saturated fat (g) |
| --- | ---: | ---: | ---: | ---: |
| [Raw coconut milk, FDC 170172](https://fdc.nal.usda.gov/portal-data/external/170172) | 230 | 15 | 263 | 21.1 |
| [Raw unenriched long-grain white rice, FDC 169756](https://fdc.nal.usda.gov/portal-data/external/169756) | 365 | 5 | 115 | 0.18 |
| [Cooked unsalted unenriched long-grain white rice, FDC 169757](https://fdc.nal.usda.gov/portal-data/external/169757) | 130 | 1 | 35 | 0.077 |

These records report total sugars. Added sugar and purine estimates come from category defaults and are listed in `fallbackMetrics`. Local catalog IDs without a source URL identify legacy estimates whose original records have not been verified individually. Volume, piece counts, unspecified amounts and substitutions introduce weight assumptions. Recipe and brand differences can also change nutrient totals. The tests check lookup, arithmetic and provenance. No independent nutrient error rate was measured.

Vietnamese naming references support the [sesame](https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/ky-thuat-tham-canh-giong-me-den-2-vo-binh-thuan-13529.html) and [peanut](https://khuyennongvn.gov.vn/portals/0/tailieu/2018/05/quynhkn/lac_in.pdf) aliases, the potential soy content of [tàu hũ ky](https://vinhlong.gov.vn/svhttdl/xem-chi-tiet-tin-tuc/id/210352) and the identification of [nấm đùi gà as a mushroom](https://tthc.most.gov.vn/index.php/ban_b/article/download/810/803/3092). Ingredient names alone cannot confirm composition or exclude cross-contact.
