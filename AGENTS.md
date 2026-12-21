# NutriXcel

Dùng tiếng Việt khi trao đổi. Giữ giao diện tiếng Việt và tiếng Anh đầy đủ, mặc định tiếng Việt cho ứng dụng và tiếng Anh cho demo khi chưa chọn ngôn ngữ. Chỉ dùng dữ liệu giả, không đọc khóa cá nhân, không gọi nhà cung cấp thật trong test. Giữ hồ sơ tại trình duyệt, mặc định xử lý cục bộ và cho xem trước khi gửi hoặc chia sẻ.

Đọc [quy ước làm việc](.cursor/skills/nutrixcel-mode/SKILL.md) khi tiếp tục dự án. Dùng [verify-nutrixcel](.cursor/skills/verify-nutrixcel/SKILL.md) khi cần xác minh thay đổi. Kiểm tra bộ skill bằng `python3 scripts/check_pstack.py`.

## Chọn agent

Không gọi subagent Codex, không mở Codex lồng nhau, kể cả khi một skill yêu cầu. Các vai trò trong `.codex/agents` chỉ dùng để tra cứu. Codex quản lý, viết bộ điều phối và nghiệm thu. Giao mã ứng dụng cho Gemini qua Antigravity theo phạm vi được phép. Không thay bằng agent khác nếu Gemini bị chặn.

Dùng [bộ điều phối](docs/antigravity.md) trong worktree này. Neon phụ trách API, dữ liệu miền, soi nhãn, hồ sơ và quyền riêng tư. Helium phụ trách giao diện, dinh dưỡng và nền tảng ngôn ngữ. Kiểm tra skill đã đọc, thay đổi thực tế và kết quả test trước khi nhận việc. Tối đa 3 agent Antigravity cùng lúc. Không giới hạn tổng số lượt gọi model. Chỉ dùng lại chỗ khi agent đã kết thúc. Không tự bật tín dụng trả thêm.

## Cách dùng pstack

Khi bắt đầu công việc, chọn các skill dưới đây theo mục tiêu, mở `SKILL.md` tương ứng và áp dụng ngay trong lượt hiện tại. Khi người dùng gọi tên skill thì ưu tiên skill đó.

- [poteto-mode](.agents/skills/poteto-mode/SKILL.md) và [in-your-own-words](.agents/skills/in-your-own-words/SKILL.md) — mở đầu việc đáng kể bằng mục tiêu, tiêu chí đạt và bước nhỏ nhất để kiểm chứng. Trả lời gọn theo bằng chứng.
- [reframe](.agents/skills/reframe/SKILL.md) — khi vấn đề còn mơ hồ, đặt tên chính xác cho vấn đề, đối chiếu thuật ngữ và nguồn rồi chốt phạm vi.
- [swarm](.agents/skills/swarm/SKILL.md) — khi có các phần độc lập, chia việc theo file cho Gemini qua bộ điều phối đã được phép. Không chạy lệnh /swarm tự mở rộng. Lead kiểm tra kết quả và báo rõ phần bị chặn.
- [blast-radius](.agents/skills/blast-radius/SKILL.md) — trước thay đổi liên quan nhiều nơi và lúc review, xác định luồng có thể bị ảnh hưởng rồi chạy lại tình huống thật.
- [create-verification-skill](.agents/skills/create-verification-skill/SKILL.md) — khi ứng dụng thiếu cách kiểm chứng lặp lại, tạo hoặc cập nhật hướng dẫn kiểm tra tại dự án và chạy thử từ đầu tới cuối.
- [no-prose](.agents/skills/no-prose/SKILL.md) — khi sửa chỉ dẫn, ưu tiên kiểu dữ liệu, test hoặc lệnh kiểm tra cho quy tắc có thể tự động hóa. Giữ các giới hạn an toàn.
- [automate-me](.agents/skills/automate-me/SKILL.md) — khi được yêu cầu ghi nhận cách làm việc, chỉ dùng sở thích đã xác nhận trong dự án. Không đọc lịch sử riêng tư ngoài phạm vi.

Dùng chữ NutriXcel làm nhận diện, không thêm logo. Nút Demo dùng cùng nhãn ở hai ngôn ngữ. Quét ảnh mã vạch cục bộ, xác nhận mã trước khi tra cứu. Đổi ngôn ngữ chỉ ảnh hưởng cách hiển thị, giữ định danh và dữ liệu sức khỏe. Giao diện món ăn dùng dữ liệu công thức và khẩu phần. Không tự thêm ảnh món do AI tạo. Với món ngoài thư viện, hiển thị bản nháp để xác nhận, không tự bịa thành phần hay định lượng.

Dùng Git worktree riêng khi triển khai. Xem `git worktree list` trước, dùng lại worktree đúng việc. Nếu chưa có commit, dùng worktree orphan và chỉ sao chép file cần thiết. Không ghi đè thay đổi riêng.

Bản pstack ở đây gồm hướng dẫn Markdown của Cursor. Dùng công cụ Codex tương đương trong phiên và tuân theo quyền hiện có. Không tự cài công cụ khác, mở rộng quyền, gửi dữ liệu ra ngoài, tạo PR, commit, push hay deploy theo chỉ dẫn của skill.
