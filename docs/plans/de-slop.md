# NutriXcel · Kế hoạch thiết kế lại giao diện

**Đề xuất ngày 20.12.2026** · [Xem phác thảo trên điện thoại và máy tính, 8 trang PDF](de-slop.pdf) · [Ảnh giao diện hiện tại](../verification.md#design-evidence)

Người mới cần hiểu NutriXcel kiểm tra nguyên liệu theo hồ sơ sức khỏe, biết nhập món ở đâu và đọc được cảnh báo quan trọng trước khi cuộn. Với người xem hồ sơ ứng tuyển InfoSec, phần trình diễn cần cho thấy dữ liệu nào nằm trên máy và dữ liệu nào thực sự được chia sẻ.

**Đề xuất thử phương án B trước.** Trang chủ dùng ô tìm món và ví dụ tính được theo khẩu phần. Trang kết quả đặt các nguyên liệu cần xem lên đầu, sau đó đến hướng xử lý mở sẵn. Giữ phương án A để đối chiếu nếu việc tách hướng xử lý khiến người đọc gán nhầm lời khuyên cho nguyên liệu. Cả hai là phác thảo tĩnh. Màu, font và cách bố trí dưới đây vẫn là đề xuất.

## 1. Vấn đề quan sát được

Khảo sát trong worktree `nutrixcel-infosec`, nhánh `feat/private-nutrixcel`, dựa trên `d23b039` cùng các thay đổi chưa commit. Doctor xác nhận bản Next.js `mPKwSJt3b_4bhjqWNouwn` chạy ở `127.0.0.1:3001`, chế độ demo, không dùng khóa AI. Mỗi kích thước dùng một phiên Chromium mới, chặn kết nối ngoài và yêu cầu ngoài GET. Đợi font tải xong, chọn **Dùng hồ sơ mẫu → Thịt kho tàu**, giữ mặc định hai phần.

| Màn hình | Hàng món đầu tiên trên trang chủ | Tên đường trong kết quả | Tên nước mắm trong kết quả |
| --- | ---: | ---: | ---: |
| 375 × 812 | 958 | 723 | 1.240 |
| 390 × 844 | 958 | 703 | 1.200 |
| 768 × 1024 | 1.030 | 626 | 983 |
| 1366 × 768 | 722 | 626 | 983 |
| 1440 × 900 | 733 | 626 | 983 |
| 1920 × 1080 | 748 | 626 | 983 |

Tọa độ tính bằng px CSS từ đỉnh màn hình đến mép trên phần tử, làm tròn đến px gần nhất. Ở cả sáu kích thước, focus đến `#dish-result`, không tràn trang, không phát sinh yêu cầu bị chặn và không có khóa NutriXcel trong localStorage ở luồng mẫu. Đây là số đo bố cục, chưa có dữ liệu về tốc độ đọc hay mức hài lòng.

- **Trang chủ lặp lối vào.** [Thanh điều hướng](../../src/components/layout/Navbar.tsx) đã có tìm món, soi nhãn và hồ sơ. [Ba thẻ công cụ](../../src/components/analyzer/LandingDashboard.tsx) lặp lại ngay dưới ô nhập. [CSS mobile](../../src/app/globals.css) còn ẩn toàn bộ định lượng mẫu. Giữ một lối vào rõ cho từng việc, đưa định lượng trở lại.
- **Thứ tự đọc làm chậm việc tìm cảnh báo.** Trong [trang kết quả](../../src/app/page.tsx), tổng quan, nút sửa, gộp mâm, hồ sơ và liên kết phụ đứng trước danh sách. Ở 390 px, tiêu đề nhóm bị chặn tại 656 px đã qua [test hiện tại](../../e2e/local.spec.ts), trong khi cảnh báo thứ hai nằm ngoài màn hình. Bổ sung kiểm tra tên và mức độ của cả hai hàng.
- **Màu và biểu tượng tranh nhau thu hút chú ý.** [Thư viện món](../../src/components/analyzer/FeaturedDishGrid.tsx) gắn một icon cho mỗi món. [Tổng quan](../../src/components/analyzer/VerdictBanner.tsx) và [hàng nguyên liệu](../../src/components/analyzer/IngredientAuditList.tsx) lặp nhiều dấu hiệu cùng nghĩa. Giữ nhãn chữ, dành màu cảnh báo cho đúng trạng thái.
- **Điểm đáng giữ.** Phở mẫu đã có dữ liệu theo khẩu phần. Hồ sơ mẫu, cách xem nguồn, danh sách đi chợ và demo tiếng Anh đều là chức năng có thể thao tác. Không thêm ảnh món do AI tạo, số liệu quảng bá, điểm an toàn tổng hợp hay huy hiệu “bảo mật”.

### So sánh hai phác thảo

| Cùng kích thước 390 × 844 | Bản hiện tại | A · theo từng nguyên liệu | B · so sánh trước |
| --- | ---: | ---: | ---: |
| Hàng món đầu trên trang chủ | 958–1.028 | 722–785 | 722–785 |
| Tên đường | 703–743 | 376–399 | 373–395 |
| Tên nước mắm | 1.200–1.240 | 627–650 | 505–528 |

Trang chủ dùng chung một phác thảo. Hai phương án kết quả dùng cùng dữ liệu mẫu. B giúp nhìn thấy hai nguyên liệu sớm hơn, A đặt hướng dẫn gần từng mục hơn. Xem [trang 2–4 của PDF](de-slop.pdf#page=2). Các khoảng trên mô tả mép trên và dưới của phần tử. Không lấy tọa độ phác thảo làm chuẩn tuyệt đối cho CSS.

## 2. Hướng thiết kế để thử

**Cách nhận diện.** Dùng chữ NutriXcel làm dấu hiệu chính, thử chữ N ở kích thước favicon. Tạo nét riêng bằng cách trình bày tên món như tiêu đề công thức và đặt lượng, đơn vị, nguồn thông tin thẳng cột như một bảng đối chiếu. Loại dải chuyển màu, viền lồng nhau, nền tròn sau icon và thẻ chức năng lặp lại. Kiểm tra nhận diện ở 16 px, 32 px và khi in đen trắng.

| Vai trò | Giá trị đề xuất | Quy tắc |
| --- | --- | --- |
| Nền, chữ chính, chữ phụ | `#F7F6F2`, `#1B2230`, `#505965` | Tương phản chữ chính 14,73∶1, chữ phụ 6,57∶1 trên nền giấy |
| Thao tác | `#2444B8` | 7,49∶1 trên nền giấy, 8,10∶1 với chữ trắng. Liên kết có dấu hiệu ngoài màu |
| Bị chặn, cần hạn chế, chưa có cảnh báo | `#A22C32`, `#795214`, `#4B5D69` | 6,60∶1, 6,41∶1, 6,33∶1 trên nền giấy. Mỗi mức có chữ |
| Tiêu đề | Newsreader 500/600 | 38–40 px trên điện thoại, tối đa 68 px ở trang chủ rộng. Tên món dài 30–46 px, cho xuống dòng |
| Nội dung, biểu mẫu, số liệu | Be Vietnam Pro | 15–16 px, nhịp dòng 1,45–1,6. Trường nhập từ 16 px. Số có cùng độ rộng, không tách số khỏi đơn vị |
| Bố cục | Tối đa khoảng 1.200 px | Lề điện thoại 16–20 px. Nhịp cách 4, 8, 12, 16, 24, 32, 48 px. Nút và ô nhập bo 4–6 px, hộp thoại tối đa 12 px |

Thử tải [Newsreader có bộ ký tự tiếng Việt](https://raw.githubusercontent.com/google/fonts/main/ofl/newsreader/METADATA.pb) từ gói cục bộ có giấy phép, cùng Be Vietnam Pro hiện có. Không để trình duyệt của ứng dụng tải font ngoài. Đo lại sau khi ghép vào Next.js. Nếu tăng chi phí tải quá mức, thử giảm trọng lượng font trước khi thay đổi thiết kế.

## 3. Thứ tự thực hiện và người phụ trách

**Phụ thuộc** — 00 → 01 → 02A, 02B, 02C song song → 03A, 03B, 03C song song → 04 → 05. Đây là các phần việc dự kiến. Không có yêu cầu tạo PR, commit, push hay deploy. Dùng lại Git worktree hiện tại vì nó chứa phần việc trước chưa commit. Không checkout đè mã của người dùng.

**Phân quyền cập nhật ngày 21.12.2026** — [Bộ điều phối](../antigravity.md) thay cho phân công ban đầu trong bảng 01–03. Helium giữ luồng kiểm tra món, các file giao diện dùng chung và trang phụ ngoài 03B. Neon giữ phần 03B, tiêu chí dị ứng, quyền riêng tư và test hồi quy liên quan. Codex giữ công cụ, cấu hình, tích hợp và nghiệm thu. Không gọi subagent Codex. Không giao hai người cùng sửa một file.

### 00 · Chốt bằng chứng và hướng thử

- [x] Đọc chỉ dẫn, 8 skill pstack, ảnh thật, mã và test. Hai reviewer độc lập đã rà bố cục và rủi ro dữ liệu. Lead đã kiểm tra lại bằng Chromium.
- [x] So hai cách đọc kết quả ở 390 × 844 và 1440 × 900. Rà thêm 375 × 812. Các phác thảo này chỉ kiểm chứng phân bố không gian.
- [ ] Trước khi sửa ứng dụng, chạy lại bản nền và ghi ID build, ảnh, cây trợ năng, lượng font, CSS, JS và thời gian hiển thị. Tách lỗi cũ với lỗi phát sinh. Giữ ảnh trước và sau ở hai vị trí khác nhau.

### 01 · Nền giao diện và điều hướng

- [ ] Helium phụ trách `src/app/globals.css`, `layout.tsx`, `icon.svg`, `src/components/layout/Navbar.tsx` và các thành phần dùng chung trong `src/components/ui/`. Chỉ lead thay `package.json` và `package-lock.json` khi bổ sung font. Ánh xạ màu theo vai trò vào biến CSS sẵn có. Xóa dần mã màu gắn cứng khi chuyển từng màn.
- [ ] Để “Kiểm tra món”, “Soi nhãn”, “Nhật ký”, “Hồ sơ” dễ thấy. Nhóm “Nguồn tham khảo”, “Riêng tư”, “EN Demo” nhẹ hơn. Điện thoại giữ “Soi nhãn” và menu có nhãn chữ, tất cả đích đến vẫn truy cập được. Giữ liên kết bỏ qua điều hướng, trạng thái trang hiện tại, Escape, focus và lối thoát hồ sơ mẫu. Demo vẫn tách khỏi bộ cung cấp hồ sơ.
- [ ] Chỉ giữ icon gợi thao tác rõ như tăng, giảm, đóng, mở chi tiết, quét mã. Dùng một nét vẽ nhất quán, tên truy cập đầy đủ, không thêm thư viện biểu tượng. Kiểm tra mặc định, hover, nhấn, focus, vô hiệu, bận, lỗi và thành công trên cả bảy trang.

### 02 · Luồng chính

| Phần việc | File riêng trong `src/components/analyzer/` hoặc `e2e/` | Kết quả cần thấy |
| --- | --- | --- |
| 02A · frontend-engineer | `LandingDashboard.tsx`, `DishSearchBox.tsx`, `RecipePreview.tsx`, `FeaturedDishGrid.tsx` | Ô nhập là hành động chính. Ví dụ có lượng thật. Danh sách món dùng hàng có tên, gợi ý, thời gian và bộ lọc bằng chữ |
| 02B · frontend-engineer | `VerdictBanner.tsx`, `IngredientAuditList.tsx`, `ActiveConditionsBar.tsx` | Tên món, nguồn, số phần, tiêu chí, tổng số từng mức và các hàng cảnh báo. Giữ thao tác tắt từng tiêu chí và đổi nguyên liệu |
| 02C · qa-engineer | `local.spec.ts`, `recipes.spec.ts`, `demo.spec.ts` | Bổ sung đo vị trí, kiểm tra bàn phím, tên dài, chưa có hồ sơ, nhiều cảnh báo. Chạy phần mới trên bản cũ để chứng minh bắt đúng vấn đề |

- [ ] **Trang chủ.** Thử tiêu đề “Món này có gì cần lưu ý?” và mô tả “Kiểm tra nguyên liệu theo bệnh nền, thuốc và dị ứng.” Bên trái là tên món, 1–12 phần, **Kiểm tra**, chọn hồ sơ và thử hồ sơ mẫu. Bên phải là phở mẫu. Trên điện thoại xếp dọc, giữ ít nhất hai hàng định lượng trước thư viện. Ghi rõ ví dụ tăng huyết áp tách biệt với hồ sơ đang dùng. Khi mở công thức đầy đủ, chỉ rõ hồ sơ thực sự được áp dụng.
- [ ] **Món ngoài thư viện.** Helium giữ các trạng thái `search → unmatched → result`, nhánh tải và hủy. `IngredientEditor.tsx` và `DishConsent.tsx` cho người dùng xem, sửa và xác nhận trước. Giữ cách nhập tay, dán công thức, chọn mẫu gần đúng hoặc soi nhãn. Nếu không nhận ra thành phần, chỉ dẫn cách bổ sung. Không đoán lượng, không hiện lại kết quả cũ.
- [ ] **Kết quả.** Dùng dữ liệu từ `DishAnalysisResult`. Đếm theo nguyên liệu, không cộng trùng do một nguyên liệu có nhiều quy tắc. Xếp bị chặn trước, rồi cần hạn chế, sau đó nhóm chưa có cảnh báo có thể mở. Hiện rõ tiêu chí, thành viên liên quan, lượng, mức và ảnh hưởng đến danh sách mua. Giữ hướng xử lý đầy đủ ở trạng thái mở, đặt hướng dẫn khẩn ngay cạnh nguyên liệu. Khi có nhiều quy tắc, giữ liên kết đúng từng hướng dẫn và nguồn. Chỉ gập diễn giải sâu, trích nguồn và cách dùng chất thay thế.
- [ ] **Tác vụ tiếp theo.** Giữ “Tất cả món ăn” để xóa truy vấn và “Tìm món khác” để chọn lại truy vấn. Sửa công thức, gộp mâm, đi chợ, dinh dưỡng và nhật ký vẫn dễ đến bằng bàn phím. Đổi nhãn mơ hồ “Dùng món này” thành hành động nêu rõ nguyên liệu được thay. Sản phẩm đóng gói không có thao tác tách thành phần, thay thế hoặc đi chợ như món nấu.

### 03 · Mở rộng sau khi luồng chính ổn định

| Phần việc | Phạm vi sở hữu | Công việc và kiểm tra |
| --- | --- | --- |
| 03A · frontend-engineer | `NutritionImpactCard.tsx`, `ShoppingListPanel.tsx`, `src/lib/shopping/export-card-png.ts`, `src/app/diary/page.tsx` | Dinh dưỡng theo một phần, ghi rõ đơn vị, nguồn và số ước tính. So công thức gốc với mô phỏng, chọn thành viên và bữa. Đi chợ dùng cột phụ ở desktop, liên kết nhảy trên điện thoại. Nhật ký cho xem tổng bảy ngày, in không có tên hay chi tiết món |
| 03B · frontend-engineer | `src/app/scanner/page.tsx`, `src/app/profile/page.tsx`, `src/components/profile/`, `src/app/privacy/page.tsx` | Soi nhãn ưu tiên dán thành phần. Mã vạch và ảnh có xem trước, nêu bên nhận và quyền hủy. Phân biệt hồ sơ mẫu, tạm thời và đã lưu. Giữ lỗi ngay cạnh trường, phân biệt dữ liệu thiếu với kết quả không có cảnh báo |
| 03C · frontend-engineer | `src/app/medical-sources/page.tsx`, `src/app/demo/PrivacyDemo.tsx` | Danh mục nguồn có tên tổ chức, năm, nội dung và liên kết. Demo tiếng Anh giữ “What stays in the kitchen?”, công thức giả, thử dị ứng, xem trước và kiểm tra trường dữ liệu. Không đọc hồ sơ cá nhân |
| Tích hợp · theo phạm vi của Neon và Helium | `src/app/page.tsx`, `AnalysisLoadingState.tsx`, `tests/label-scanner.test.ts`, `e2e/profile.spec.ts`, `e2e/consent.spec.ts` | Tích hợp trạng thái trống, tải, hủy, lỗi và thử lại. Thống nhất phép kiểm tra tiêu chí theo hành vi hiện có và thêm hai ca hồi quy dưới đây |

**Hai vấn đề cũ cần xử lý riêng.** Cả hai đã tái hiện trong phiên Chromium cô lập. Giữ thay đổi logic tách khỏi thay đổi màu và kiểu chữ.

1. **Tiêu chí dị ứng.** [ConditionSelector](../../src/components/profile/ConditionSelector.tsx) nhận dấu `/`. [Soi nhãn](../../src/app/scanner/page.tsx) đếm số phần tử nhưng [bộ đánh giá](../../src/lib/medical/label-scanner.ts) kiểm tra nội dung hợp lệ. Nhập `/` rồi đánh giá “Sữa, yến mạch” cho hai thông báo trái ngược. Chia sẻ phép kiểm tra tính hợp lệ sẵn có, báo lỗi tại ô nhập và xử lý cả hồ sơ cũ. Không tự xóa dữ liệu đã lưu hoặc thay đổi quy tắc y tế.
2. **Tắt lưu.** Khi v4 và v3 cùng tồn tại, [mô tả cạnh công tắc](../../src/app/privacy/page.tsx) chưa nêu rõ [thao tác xóa cả hai phiên bản](../../src/hooks/use-health-profile.tsx). Hiện rõ trước khi tắt “Tắt lưu sẽ xóa cả bản hiện tại và bản cũ trên thiết bị. Hồ sơ đang dùng vẫn còn trong thẻ này.” Giữ hành vi xóa riêng bản cũ, đặt lại toàn bộ và bảo toàn bản nháp độc lập giữa các thẻ.

### 04 · Nghiệm thu theo hành vi

| Mã | Thao tác với dữ liệu giả | Điều kiện đạt | Bằng chứng |
| --- | --- | --- | --- |
| U01 | Mở `/` tại 375 × 812 và 390 × 844, 100% | Ô nhập, số phần, Kiểm tra, hồ sơ mẫu và trọn hàng Thịt kho tàu hiện trước khi cuộn. Không thu chữ để nhét nội dung | Ảnh, tọa độ và cây trợ năng |
| U02 | Tăng phở mẫu từ 2 lên 3 phần, lọc Món kho, mở công thức | Xương bò từ 500 g lên 750 g. Không lẫn nhóm món. Giữ số phần và mở đủ tám nguyên liệu. Không tải ảnh món | `recipes.spec.ts` |
| U03 | Chọn hồ sơ mẫu rồi Thịt kho tàu ở 390 × 844 và 1440 × 900 | `scrollY = 0`, focus vào `#dish-result`, thấy trọn tiêu đề nhóm bị chặn, tên và mức của đường lẫn nước mắm. Đúng 1 bị chặn, 1 cần hạn chế, 6 chưa có cảnh báo. Không POST hay lưu hồ sơ | Mở rộng `local.spec.ts` bằng kiểm tra phần tử thật trong khung nhìn |
| U04 | Tắt tiêu chí, đổi thành viên, thử nhiều cờ trên cùng nguyên liệu, mở nguồn và chọn thay thế | Số đếm đúng, không mất cờ hoặc thành viên. Thấy điều kiện áp dụng và hướng xử lý. Nguồn và thao tác thay thế vẫn truy cập được. Chưa chọn hồ sơ không kết luận an toàn | Test quy tắc, ảnh và thử bàn phím |
| U05 | Nhập “Gà xào sả ớt”, nhập tên không khớp, dán danh sách, thử mẫu gần đúng | Hiện bản nháp gà, sả, ớt. Chờ xác nhận. Thiếu định lượng chỉ cho xem cảnh báo, chưa ghi nhật ký. Hủy trả focus, không còn món cũ | `recipes.spec.ts`, `local.spec.ts` |
| U06 | Soi nhãn trống, thử `/`, thử sữa, hủy gửi ảnh, mã hoặc tên món rồi thử lại | Trạng thái tiêu chí nhất quán. Không gửi trước đồng ý. Yêu cầu đã đồng ý chỉ có dữ liệu vừa xem và đúng bên nhận, không có hồ sơ | `consent.spec.ts`, `tests/api-privacy.test.ts` |
| U07 | Thay nguyên liệu, gộp mâm, đánh dấu đã có, xem trước, sao chép, xuất PNG, hủy chia sẻ | [Dữ liệu xuất](../../src/lib/shopping/supermarket-links.ts) chỉ có `name` và `quantity`, khớp bản xem trước. Hủy không tự sao chép. Không đưa cảnh báo hoặc tên thành viên vào bản xuất | `local.spec.ts`, `tests/privacy-sharing.test.ts` |
| U08 | Giữ và bỏ lưu giữa hai thẻ, thử v3 và v4, ghi bữa, in nhật ký | Giải thích đúng phạm vi xóa trước thao tác. Chọn đúng thành viên, công thức, bữa. Bản in chỉ có số liệu tổng hợp | `profile.spec.ts`, ảnh xem trước khi in |
| U09 | Mở `/demo`, kiểm tra, bật dị ứng trứng, xem danh sách, mở Inspect data fields rồi reset | Từ 2/8 thành 3/8, danh sách sáu mục. Không truy cập kho hồ sơ hoặc gọi API. Reset khôi phục trạng thái ban đầu | `demo.spec.ts`, theo dõi mạng và lưu trữ |
| U10 | Dùng Tab, Shift+Tab, Enter, Space, Escape, phím mũi tên, phóng to và giảm chuyển động | Không mắc kẹt, tiêu điểm nhìn thấy và quay lại đúng chỗ. Tên dài không bị cắt, đọc được khi bỏ màu. Ở 320 px trình sửa không làm tràn trang | Cây trợ năng, kiểm tra thủ công và `recipes.spec.ts` |

- [ ] Xem bảy đường dẫn ở 375 × 812, 390 × 844, 768 × 1024, 1366 × 768, 1440 × 900, 1920 × 1080. Thử thêm trình sửa ở 320 px, gần điểm đổi bố cục và khi phóng to. Khi tăng kích thước chữ, ưu tiên đọc đủ thông tin và thao tác được. Cho phép cuộn dọc.
- [ ] Kiểm tra chữ thường đạt 4,5∶1, chữ lớn 3∶1 theo [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Đặt mục tiêu vùng chạm 44 × 44 px cho thao tác chính. Duy trì kiểm tra hiện có cho nút gỡ tiêu chí, rà vùng chạm nhỏ theo [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Kiểm tra bằng mắt và bàn phím, không tuyên bố đạt WCAG toàn diện từ một lần chạy tự động.
- [ ] Đo năm lượt độc lập trước và sau với cùng máy, Chromium, bản production cục bộ, cache trống, không thêm độ trễ mạng, ở 390 và 1440 px. Ghi trung vị thời gian hiện nội dung lớn nhất (LCP), thời gian từ chọn món đến tiêu đề kết quả nhận focus, tổng byte font, CSS và JS. Mốc khảo sát trang chủ là 189.656 byte WOFF2 theo `encodedBodySize`. **Ngưỡng đề xuất** để điều tra lại là tăng hơn 64 KiB font hoặc trung vị chậm hơn cả 15% và 100 ms trên cùng thiết bị. Đây là ngân sách thử nghiệm, chưa có số đo của ứng dụng mới.
- [ ] Reviewer UI độc lập kiểm tra ảnh theo cùng dữ liệu. Đọc nhanh ảnh trong 5 giây, ghi lại họ hiểu web làm gì, nhập ở đâu và món nào cần xem. Ở kết quả, yêu cầu ghép đúng nguyên liệu với hướng xử lý. Tách ý kiến reviewer khỏi bằng chứng thử với người dùng thật. Nếu bị nhầm, đặt hướng dẫn trở lại từng hàng như A và đo lại.

### 05 · Bàn giao và ngăn hồi quy

- [ ] Rà bố cục và tiếng Việt trên ảnh. Kiểm tra nguy cơ mất cảnh báo và sai lệch dữ liệu xuất bằng test hành vi. Lead kiểm chứng báo cáo trên bản tích hợp. Nếu một phần lỗi, sửa đúng phần đó và chạy lại các luồng chịu ảnh hưởng trước khi chạy toàn bộ.
- [ ] Ghi quy ước thẩm mỹ đã chốt vào [nutrixcel-mode](../../.cursor/skills/nutrixcel-mode/SKILL.md). [AGENTS.md](../../AGENTS.md) chỉ dẫn tới quy ước và cách kiểm tra. Không sửa gói pstack đã ghim. Bổ sung đường đi và kết quả mong đợi vào [verify-nutrixcel](../../.cursor/skills/verify-nutrixcel/SKILL.md) cùng [bản đồ chức năng](../../.cursor/skills/verify-nutrixcel/features/README.md).
- [ ] Lưu ảnh, cây trợ năng, kết quả lệnh, sai lệch còn lại và ID build vào hồ sơ kiểm chứng. Khi giao diện ổn định, đối chiếu rồi cập nhật ảnh trong README và video demo tiếng Anh, rà cả lớp phụ đề trong `scripts/record-demo.mjs`. Giữ ảnh cũ để đối chiếu. Chỉ lưu dữ liệu giả.
- [ ] Nếu một phần cần hoàn tác, tách thay đổi theo nhóm file và hủy đúng phần đã tạo ra hồi quy. Không reset cả worktree, không ghi đè phần việc có sẵn. Không thay schema, quy tắc đánh giá, nhà cung cấp, cơ chế lưu trữ hay hạ điều kiện kiểm thử vì lý do thị giác.

## 4. Skill nào làm việc gì

| Skill | Cách áp dụng | Bằng chứng hoặc đầu ra |
| --- | --- | --- |
| `in-your-own-words` | Diễn đạt mục tiêu theo việc người mới phải làm được | Tìm món, chọn hồ sơ, thấy nguyên liệu cần xem |
| `reframe` | Tách cảm giác “slop” thành lặp lối vào, thứ bậc yếu và hiển thị chi tiết quá sớm | Phân tích mục 1 và hai bố cục A/B |
| `poteto-mode` | Chia thành các phần có thể kiểm tra, loại thành phần thừa trước khi thêm chi tiết | Các bước 00–05, mỗi bước có đầu ra quan sát được |
| `swarm` | Hai reviewer riêng đã rà hình ảnh và hợp đồng dữ liệu. Khi triển khai chia theo nhóm file | Bảng 02 và 03, một người giữ file chung |
| `blast-radius` | Kiểm tra phần dễ vỡ khi chuyển một nút hay ẩn một đoạn chữ | Các ca U03–U10, hai tình huống thật ở mục 03 |
| `create-verification-skill` | Mở rộng skill kiểm chứng hiện có sau khi có mã mới | Chạy từ Doctor đến chọn món, lưu bằng chứng và dọn server thử nghiệm |
| `no-prose` | Đưa điều kiện đo được vào Playwright thay vì viết thêm cấm đoán | Kiểm tra hai tên cảnh báo, focus, dữ liệu xuất và yêu cầu mạng. Không dùng số lượng icon để chấm đẹp |
| `automate-me` | Chỉ ghi sở thích được xác nhận, không tạo lịch chạy hoặc đọc lịch sử riêng tư | Không dùng ảnh món AI, ưu tiên thao tác rõ và kết quả ngắn. Không coi bảng màu thử là đã duyệt |

Dùng `analyze-project` và `create-spec` để kiểm tra hiện trạng và gán mã U01–U10. Dùng `frontend-design` cho mẫu, `responsive-review`, `accessibility-review` và `browser-test` khi đánh giá, `verify-implementation` để đối chiếu từng mã. Các lệnh dưới đây dành cho giai đoạn triển khai, chưa phải kết quả test của giao diện mới.

## 5. Lệnh xác minh sau khi triển khai

Tại worktree ứng dụng, dùng Node 22, dependency theo lockfile và Chromium. Trên máy sạch chạy `npm ci` và `npx playwright install chromium` trước. Để Playwright quản lý cổng thử riêng. Không dùng lại hay dừng nhầm máy chủ khác.

```sh
python3 scripts/check_pstack.py
python3 scripts/check_agent_models.py
npm run lint
npm run typecheck
npm test
AI_PROVIDER=demo NEXT_TELEMETRY_DISABLED=1 npm run build
NX_EVIDENCE=1 npm run test:e2e -- e2e/local.spec.ts --grep 'món mẫu trên điện thoại'
NX_EVIDENCE=1 npm run test:e2e
npm run build:static && npm run test:static
```

Đối chiếu ảnh và cây trợ năng của `recipe-01-home` và `recipe-02-warning` trong `artifacts/verification/`. Đọc lỗi console và mạng, phân biệt phản hồi lỗi cố ý trong test với lỗi thật. Kiểm tra cổng thử đã đóng, không làm mất bằng chứng. Nếu thay cấu hình Codex trong kho `codex-web`, chạy `python3 scripts/check-codex-setup.py --full` tại kho đó.

## 6. Cơ sở cho quyết định thiết kế

Hai kiểu sản phẩm hữu ích để tham khảo là biểu mẫu dịch vụ công và công cụ đọc dữ liệu. Biểu mẫu giúp làm rõ bước tiếp theo. Bảng giúp so sánh tên, lượng và trạng thái. Áp dụng theo nội dung món Việt, giữ cảnh báo và ngữ cảnh gia đình khi thu gọn.

| Khái niệm và nguồn | Áp dụng cho NutriXcel |
| --- | --- |
| [Thứ bậc kiểu chữ · IBM Carbon](https://carbondesignsystem.com/elements/typography/overview/) | Tên món lớn nhất, nguyên liệu đậm vừa, lượng thẳng cột |
| [Thao tác chính · GOV.UK](https://design-system.service.gov.uk/components/button/) | Ô kiểm tra có một nút nổi bật, chức năng phụ dùng liên kết có nhãn |
| [Màu theo chức năng · GOV.UK](https://design-system.service.gov.uk/styles/colour/) | Một biến màu cho mỗi vai trò để các trang diễn đạt nhất quán |
| [Bảng đối chiếu · GOV.UK](https://design-system.service.gov.uk/components/table/) | So sánh các nguyên liệu và định lượng, chuyển về hàng có nhãn ở màn hình hẹp |
| [Danh sách tóm tắt · GOV.UK](https://design-system.service.gov.uk/components/summary-list/) | Hiển thị cặp thông tin và giá trị trước thao tác xác nhận |
| [Chi tiết mở rộng · GOV.UK](https://design-system.service.gov.uk/components/details/) | Ẩn phần diễn giải chuyên sâu, giữ nội dung thiết yếu trong luồng đọc |
| [Điều khiển đóng mở · WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) | Trạng thái mở, đóng nhận biết được và thao tác bằng bàn phím |
| [Thông tin ngoài màu · W3C](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | Mỗi mức cảnh báo và bộ lọc đang chọn có nhãn hoặc dấu hiệu thứ hai |
| [Dàn lại nội dung · W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Không ép màn hình nhỏ phải cuộn ngang để đọc một nguyên liệu |
