# Shopping list

The shopping panel builds a shareable list from the current dish while excluding items the user already has.

## Sub-features

- `shopping-preview` reviews items before sharing.
- `shopping-share` handles the share action and cancellation.
- `shopping-copy` copies the preview text.
- `shopping-png` downloads a PNG matching the preview.

## How to get to it (user POV)

- Open `/`, load the sample profile and `Thịt kho tàu`, then use the shopping panel.

## Driving it with Playwright

Preconditions:

- Start a fresh browser context and load the sample dish using `Dùng hồ sơ mẫu` and `Thịt kho tàu`.
- Use only the browser API stubs provided by `e2e/local.spec.ts`.

- **Exclude an available item.** Check `Đã có sẵn trứng vịt` and choose `Xem trước danh sách`. The dialog preview omits the egg and health or profile details.
- **Share.** Choose `Chia sẻ`. The test share stub records the preview text and simulates cancellation.
- **Copy.** Choose `Sao chép`. The clipboard stub contains the preview text.
- **Download.** Choose `Tải PNG`. The downloaded file is named `danh-sach-di-cho.png` and its drawn text matches the preview.

## Gotchas

- Verify the preview before triggering share, copy, or download.
- The share stub intentionally rejects to represent user cancellation.
- `e2e/local.spec.ts` covers `danh sách mua được xem trước, hủy chia sẻ không sao chép, PNG khớp bản xem trước`.
