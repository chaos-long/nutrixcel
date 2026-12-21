# Profile, privacy, and diary

These routes let a user manage a health profile, choose whether it persists on the device, erase NutriXcel data, and review logged meals.

## Sub-features

- `profile-edit` edits a profile and household members.
- `privacy-retention` toggles device storage and handles legacy profile data.
- `privacy-erasure` confirms deletion of NutriXcel data.
- `diary-log` reviews meals and prints a privacy-preserving summary.

## How to get to it (user POV)

- Open `/profile`, `/privacy`, or `/diary` directly.
- From the primary navigation choose `Hồ sơ & BMI` or `Nhật ký`.
- From profile choose `Quản lý lưu trữ và quyền riêng tư`.

## Driving it with Playwright

Preconditions:

- Use a fresh browser context and synthetic profile values.
- Begin with device saving disabled unless a recipe explicitly enables it.

- **Profile and diary.** On `/profile`, fill `Họ tên (tùy chọn)` and add a test allergy; open `/diary` and choose a sample meal such as `Phở bò tái nạm`. The heading reports `Các bữa đã ghi hôm nay (1)`.
- **Retention.** Open `/privacy` and enable the switch `Lưu trên thiết bị này`. After reload the profile and meal remain available. Disable it and reload to confirm transient data clears.
- **Erase.** Choose `Xóa dữ liệu NutriXcel`, then `Xóa tất cả` in the confirmation dialog. NutriXcel profile fields clear.
- **Print diary.** Open `/diary`, choose `In / Lưu PDF`, and inspect the print view. The 7-day table is visible while member identity and dish details are hidden.

- **U08.** With v4 and v3 present, verify the switch explains both deletions before disabling storage. Check the active profile stays in the current tab, another tab keeps its unsaved draft and reloading clears the temporary profile.

## Gotchas

- Use separate browser contexts for independent users. A separate tab in the same context shares saved storage.
- Device persistence changes reload behavior, so restore a fresh context between cases.
- E2E coverage is in `e2e/profile.spec.ts`, tests `hồ sơ mặc định chỉ ở bộ nhớ; bật lưu mới giữ qua tải lại`, `xóa cần xác nhận, xóa đúng dữ liệu NutriXcel ở cả hai thẻ`, and `in nhật ký chỉ hiển thị tổng theo ngày và ẩn nhận dạng, chi tiết món`.
