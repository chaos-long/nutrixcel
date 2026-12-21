# Label scanner

The scanner assesses typed label data or processes an image or barcode only after the user reviews and confirms the outgoing data.

## Sub-features

- `scanner-text` assesses ingredients and nutrition values.
- `scanner-image` previews an image and requests consent before OCR.
- `scanner-barcode` previews a barcode and requests consent before lookup.
- `scanner-clear` clears entered label data.

## How to get to it (user POV)

- Open `/scanner` directly or choose `Soi nhãn` from navigation.
- Use the text fields, `Ảnh nhãn` tab, or `Mã vạch` tab.

## Driving it with Playwright

Preconditions:

- Open `/scanner` in a fresh browser context.
- Use synthetic label values and the E2E route mocks only.

- **Assess text.** Fill `Bảng thành phần` and choose `Đánh giá nhãn`. The `Kết quả đánh giá` region shows an assessment or explains missing data.
- **Clear label.** Choose `Xóa dữ liệu nhãn`. The product and ingredient fields are empty and result articles are absent.
- **Image consent.** Choose `Ảnh nhãn`, provide the test's synthetic image, then choose `Xem trước gửi ảnh`. In `Xác nhận gửi ảnh nhãn`, choose `Đồng ý và gửi ảnh`. The ingredient field contains the mocked label text.
- **Barcode consent.** Choose `Mã vạch`, fill `Mã vạch (8–14 chữ số)`, preview it, then choose `Đồng ý và gửi mã vạch`. The ingredient field contains the mocked label text.

- **U06.** A stored slash remains editable without activating a health criterion. Confirm inline validation references the allergy input, then add a valid milk allergy. Verify the scanner reports the milk finding and does not send the profile.

## Gotchas

- Missing nutrition values or health criteria must not produce an all-clear result.
- Consent is required again for each image or barcode submission.
- `e2e/consent.spec.ts` covers `nhãn trống và thiếu tiêu chí không kết luận an toàn`, `Sữa không đường vẫn cảnh báo dị ứng sữa và xóa dữ liệu nhãn`, `OCR chỉ gửi ảnh đã xem trước sau khi xác nhận từng lần`, and `mã vạch chỉ gửi mã đã xem trước và yêu cầu đồng ý lại`.

## Barcode photo

Run `npm run test:e2e -- e2e/barcode.spec.ts` against the production demo build. The fixtures use genuine EAN/UPC patterns, including invalid images. Check the image stays in the browser, consent shows only the code and the POST contains the approved code. The static export retains direct label entry.
