# Điều phối NutriXcel qua Antigravity

Codex giữ bộ điều phối, số phiên đang hoạt động, phạm vi file và nghiệm thu. Neon nhận hồ sơ và quyền riêng tư. Helium nhận giao diện và kiểm thử hiển thị. Chỉ hai model này được phép triển khai ứng dụng. Không mở agent Codex kể cả khi một skill bên thứ ba đề nghị.

## Kiểm tra trước khi chạy

Dùng worktree phát triển NutriXcel trên Linux, Python 3.11 trở lên, Node 22, Chromium của Playwright và Antigravity CLI đã đăng nhập. Kiểm tra các thay đổi chưa commit và giữ nguyên file có sẵn. Đọc [nhiệm vụ Neon](../.agents/briefs/neon.md) và [nhiệm vụ Helium](../.agents/briefs/helium.md).

    python3 scripts/check_pstack.py
    python3 scripts/check_agent_models.py
    python3 scripts/test_antigravity.py
    python3 scripts/antigravity.py dry-run
    python3 scripts/antigravity.py status

Các bước này không gọi model. Bộ thử dùng tiến trình giả lập. CI chỉ chạy phần kiểm tra ngoại tuyến.

## Chạy và giám sát

Lệnh sau khởi động một đợt đã được phép. Dùng một terminal riêng. Để tạm dừng sau mỗi vòng kiểm thử và cho người điều phối xem lỗi, thêm tùy chọn --step.

    systemd-inhibit --what=sleep --mode=block --why=NutriXcel python3 -u scripts/antigravity.py run

Có thể kiểm tra hoặc dừng từ một terminal khác trong cùng kho Git.

    python3 scripts/antigravity.py status
    python3 scripts/antigravity.py stop

Chạy tiếp trong đúng worktree bằng lệnh sau. Trạng thái và các lượt trước đó được giữ lại.

    python3 scripts/antigravity.py resume --step

Để chỉ giao lại một lỗi cụ thể, dùng resume --step --feedback với đường dẫn tới tệp JSON cục bộ trong artifacts/manager. Khóa là neon hoặc helium, giá trị là lỗi tái hiện được với tiêu chí kiểm tra. Chỉ dùng dữ liệu thử. Không đưa khóa, hồ sơ hay log nguyên bản vào phản hồi.

**Chỉ giới hạn số agent đồng thời.** Bộ điều phối giữ khóa chung cho các Git worktree và đếm các tiến trình agy của cùng người dùng trên Linux, kể cả đang chờ hoặc tạm dừng. Tối đa 3 agent Antigravity cùng lúc. Khi đủ chỗ, các phần độc lập chạy song song. Khi đủ ba phiên, chờ phiên kết thúc. Không giới hạn tổng lượt gọi hoặc đặt lại theo giờ.

Quy tắc điều phối áp dụng cho các lượt khởi chạy qua bộ điều phối. Các phiên do người dùng mở bên ngoài được tính nếu nhìn thấy trên máy lúc kiểm tra. Bộ điều phối không thể chặn thao tác mở thủ công hay phiên chạy ở thiết bị khác. Chạy đến khi kiểm tra đạt. Nếu hết quota, tiến trình treo, có xung đột hoặc các vòng lặp lại cùng lỗi mà không tiến triển, ghi nhận nguyên nhân để người điều phối xử lý. Không tự mua tín dụng, đổi model hoặc phát lại một nhiệm vụ đã hoàn tất.

## Quyền và bằng chứng

Mỗi nhiệm vụ dùng một worktree tạm tách từ HEAD với bản sao mã và hướng dẫn hiện tại theo danh sách cho phép. Không sao chép file môi trường, khóa, dữ liệu trình duyệt hay lịch sử hội thoại. Antigravity chạy qua CLI cục bộ và gửi ngữ cảnh được chọn tới dịch vụ Gemini. Không tự cấp trust hoặc dùng cờ bỏ qua kiểm tra quyền.

Các phiên dùng [headless](https://antigravity.google/docs/cli/headless/) với tên agent và model cụ thể, tắt [tín dụng bổ sung](https://antigravity.google/docs/cli/credits/) trong phiên. Các [định nghĩa agent](https://antigravity.google/docs/subagents/?tab=cli) chỉ cấp công cụ đọc và sửa file. [Hook](https://antigravity.google/docs/hooks/) kiểm soát phạm vi trên bản sao. Không dùng lệnh [swarm](https://antigravity.google/docs/swarm/) có thể tự thêm người giám sát và kiểm tra.

Kiểm tra các tệp sau trong artifacts/manager, theo mã đợt và số thứ tự lượt gọi.

- report.json lưu trạng thái đợt, số lượt đã đặt, lỗi và nhiệm vụ còn lại.
- progress.json lưu model, số lần dùng công cụ, bằng chứng đọc skill và token nếu CLI cung cấp.
- confirmed_reads trong progress.json ghi nhận các lần đọc thành công trước khi sửa. Đối chiếu với skills từ hook của bản sao. Cả hai phải xác nhận đủ tài liệu. Hai lượt đầu có thêm skill-events.json đối chiếu từ câu trả lời công cụ. Không lưu toàn bộ nội dung công cụ.
- changes.patch và response.txt phục vụ kiểm tra thay đổi và đối chiếu rủi ro. Giữ ở máy.
- checks-N chứa mã thoát và log từng lệnh. Khi kiểm thử thành công, đối chiếu ảnh và cây trợ năng với [U01–U10](plans/de-slop.md), kiểm tra riêng kết quả và giao diện bằng [quy trình ứng dụng](../.cursor/skills/verify-nutrixcel/SKILL.md).

Không công nhận hoàn thành chỉ dựa vào phản hồi của model. Kiểm tra quyền sở hữu file, không hạ tiêu chí test, không ghi đè thay đổi đồng thời. Nếu thiếu bằng chứng hoặc có xung đột, giữ bản vá riêng và xác minh trước khi tích hợp. Không commit, push hay triển khai công khai.

Sau khi xem ảnh và xác minh các ca đã giao, người điều phối chạy `python3 scripts/antigravity.py accept` để kết thúc. Lệnh đối chiếu mã bản dựng với báo cáo trình duyệt, kiểm tra mã thoát của tất cả các bước và cộng số token CLI báo về. Số token không phải hóa đơn. Nếu thiếu dữ liệu, báo cáo ghi rõ lượt nào chưa có số đo.
