# Home and meal analysis

Home lets a user find a dish, inspect its analysis, adjust ingredients or a meal tray, and log a portion.

## Sub-features

- `home-sample` loads a sample profile and recipe.
- `home-search` searches dishes and confirms suggested matches.
- `home-manual` recognizes names in unlisted recipes or enters a pasted ingredient list for review.
- `home-log` records a portion and opens the diary.
- `home-tray` combines dishes and changes the active tray.

## How to get to it (user POV)

- Open `/` and choose `Dùng hồ sơ mẫu` then a recipe button such as `Thịt kho tàu`.
- Use the searchbox to search for a dish.
- Choose `Tự nhập nguyên liệu` to enter ingredients.
- Choose `Ghi một phần` and then `Xem nhật ký`.
- Choose `Gộp mâm cơm` to manage a tray.

## Driving it with Playwright

Preconditions:

- Start from a fresh browser context on `/`.
- Use the test's sample profile and dish; do not enter personal data.

- **Load sample.** Choose `Dùng hồ sơ mẫu` and `Thịt kho tàu`. `#dish-result` contains `Thịt kho tàu`.
- **Unlisted recipe.** Search `Gà xào sả ớt`, choose `Xem và bổ sung nguyên liệu`, review three suggestions and fill quantities. Missing quantities prevent nutrition logging.
- **Manual dish.** Choose `Tự nhập nguyên liệu`, fill `Tên nguyên liệu 1` and `Lượng 1`, then choose `Xác nhận và kiểm tra`. `#dish-result` shows the submitted dish name.
- **Log portion.** Choose `Ghi một phần` then `Xem nhật ký`. The diary contains the dish.
- **Tray update.** Choose `Gộp mâm cơm`, `Tất cả món ăn`, and `Cá kho tộ`; reopen the tray and remove `Thịt kho`. The tray count updates to `Cả mâm cơm (1)`.

- **U01–U04.** At 375×812 and 390×844, verify the entire first recipe button fits before scrolling. After sample activation and dish selection, check the comparison articles for sugar and fish sauce at 390×844 and 1440×900. Each has one level-four heading and an explicit severity. Verify focus, citations, keyboard toggles and guidance for every affected member.
- **U05 and U10.** For a manually edited recipe without warnings, quantities are visible on arrival. Check the ingredient editor at 320 px and verify Escape restores focus.

## Gotchas

- Similar sample matches require explicit confirmation before analysis.
- The exact search results depend on the built-in sample data. For unlisted recipes, run `e2e/recipes.spec.ts`.
- E2E coverage is in `e2e/local.spec.ts`, tests `món mẫu trên điện thoại có cảnh báo ở màn hình đầu, không gửi hồ sơ`, `mẫu gần đúng chờ xác nhận và không hiển thị món cũ khi nhập tay`, and `cập nhật mâm cơm và chuyển phiên bản trước khi ghi bữa`.

## English and AI

Run `npm run test:e2e -- e2e/locale.spec.ts e2e/nutrition.spec.ts`, `node scripts/check-localization.mjs` and the unit tests. Exercise a known English dish, switch locale in an open result, and use a mocked Gemini draft for an unknown dish. Real provider acceptance is a separate manual check with the owner's configured key.
