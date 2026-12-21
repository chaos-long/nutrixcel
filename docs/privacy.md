# Your data in NutriXcel

You can check a dish or paste a food label without saving a profile or contacting a food or AI service. NutriXcel compares ingredients with the selected household members' health information in your browser. **Saving, sending a lookup and sharing a result are separate choices.**

For a walkthrough with fictional data, open **EN Demo** (`/demo`). It runs separately from your personal profile, with no saved demo state or live lookups. Open it in a separate tab to preserve unsaved work. On the main site, **Dùng hồ sơ mẫu** switches to a temporary sample profile. **Thoát hồ sơ mẫu** discards sample edits and returns to your personal profile.

## What stays in your browser

On a first visit, NutriXcel keeps a new profile in memory. Reloading or closing the tab normally loses those edits. Local dish search, ingredient edits, label text checks and nutrition estimates run on the device. For a recipe outside the library, the app can prefill ingredients named in the dish or split a list you paste. Check the draft for missing ingredients and quantities. The draft is never sent to an AI provider by the search or paste action. The site still loads pages and assets from a host. A server-backed version can also check which provider is available, without attaching your profile or search text.

Under **Quyền riêng tư** (`/privacy`), turn on **Lưu trên thiết bị này** only on a private device. This saves the following data in your browser and restores it on later visits.

- Your profile name, household member names and IDs, who is selected, and who you are editing.
- Each member's conditions, medication groups and allergies. Ask before entering another person's information.
- Age, height, weight, gender and activity level for the profile.
- Up to 6 recent dish names and 200 meal entries. An entry includes the member, date, meal, dish, portions, nutrient estimates, avoided ingredients, a record ID and creation time.

There is no app password or app-level encryption for this copy. Anyone using that browser profile may see it. Other pages on the [same web origin](https://html.spec.whatwg.org/multipage/webstorage.html) can also access the storage, even under a different path. Photos, pasted label text and recipe notes have no dedicated field in the saved profile. A dish name can still contain personal information.

## Before sending a lookup

When available, each live lookup has its own preview. Check the recipient and the content. For dish and image requests the browser also sends the recipient name in a header. A change of configured provider requires fresh confirmation. Choose **Hủy** to cancel, or confirm that one request. The static GitHub Pages version offers local checks only. Shopping links and exports are separate actions.

| Action | What the NutriXcel server receives after confirmation | What goes on to another service |
| --- | --- | --- |
| **Tách bằng AI** | Dish name, servings, optional recipe notes and confirmation | The configured AI service receives the dish details in a recipe prompt. |
| **Ảnh nhãn** | The original image data, image mode and confirmation | The AI service receives a re-encoded JPEG and instructions to read the label. |
| **Mã vạch** | The 8–14 digit barcode, barcode mode and confirmation | [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/tutorial-off-api/) receives the barcode in a product lookup URL. |

NutriXcel does not attach your health profile to these requests. **Remove names, health details and identifying backgrounds yourself.** The file may contain location or camera metadata that you cannot see in the preview. The original reaches the NutriXcel server before it [removes metadata](https://sharp.pixelplumbing.com/api-output/). Text, faces and addresses visible in the image can survive. Paste just the ingredients if you are unsure.

The AI service can be [Google Gemini](https://aistudio.google.com/docs/terms), [OpenAI](https://developers.openai.com/api/docs/guides/your-data) or [OpenRouter and its model providers](https://openrouter.ai/docs/guides/privacy/provider-logging). Their handling and retention policies vary. A Gemini dish request may be retried once. A fallback recipe or an error can appear after data has already left the device. Canceling after submission cannot recall it.

## Check what you share

- **Shopping list.** Mark items you already have. Choose **Xem trước danh sách** and read each remaining name and quantity. **Sao chép**, **Tải PNG** and, where supported, **Chia sẻ** use that preview. The list omits separate fields for diagnoses, warnings and excluded ingredients. A product name or a substitution may still suggest a dietary restriction.
- **Store search.** **Tìm mua** opens Google Shopping, Farmers Market, Organica or Tiki with the displayed search term in the URL. It can be recorded by the destination or in browser history. This action is independent of the shopping preview.
- **Diary.** Printing includes daily nutrient totals for the last 7 days from recorded meals, without member names or health details. Review the daily totals before saving a PDF or printing. The resulting file can still reveal eating habits. Keep it private.

## Remove saved information

1. Open **Quyền riêng tư**. Turning **Lưu trên thiết bị này** off removes the saved profile and any remaining legacy copies while keeping your current data in this tab. Other tabs using that saved profile clear it. Independent temporary drafts survive this change.
2. If an older v2 or v3 profile appears, it stays inactive until you decide. When both are readable the app offers v3. If you already have a saved current profile, you can delete the leftover legacy copy separately. Otherwise **Giữ hồ sơ cũ** replaces temporary edits and saves the old profile in the current format. **Xóa hồ sơ cũ** removes the old copies and keeps your current edits. Removing a household member also deletes that member’s meal entries from the diary. The app attempts to strip recognized old AI key fields when reading storage. Deleting a local key does not revoke it with the provider.
3. For a full reset, choose **Xóa dữ liệu NutriXcel** and confirm **Xóa tất cả**. This clears the current session, turns saving off and attempts to remove current and legacy profiles, the diary, recent dishes and the old dish cache. If the browser reports an error, check site storage permissions and retry.

Reset applies to this browser and site. Other open tabs may miss the reset, so close them too. Other devices, downloads, clipboard history, printed reports, shared messages, hosting logs and provider records can remain. Remove copies separately wherever you control them.

## Using the results

A missing warning cannot establish that food is safe. Recipes vary, label recognition can miss words, and a barcode record can be incomplete. [Read the package for allergens](https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies) and [ask a clinician or pharmacist about medication interactions](https://www.fda.gov/drugs/resources-drugs/drug-interactions-what-you-should-know). NutriXcel offers ingredient checks and estimates only.

See the [data flow and threat model](security.md) for the technical details.
