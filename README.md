# NutriXcel v2 — Sổ kiểm duyệt nguyên liệu y khoa & Tương tác thuốc

Phiên bản tái thiết kế toàn diện của **NutriXcel** ([chaos-long/Website-for-meal-planning](https://github.com/chaos-long/Website-for-meal-planning)), chuyển đổi từ mô hình *đề xuất thực đơn cứng* sang **Lá chắn ngăn cản & Cảnh báo nguyên liệu theo bệnh nền và thuốc kê đơn**, tối ưu cho thói quen nấu ăn và đi chợ thực tế tại Việt Nam.

## Điểm cốt lõi (Vượt xa khung chat AI)

1. **Kiến trúc 2 lớp minh bạch (Giải quyết bài toán niềm tin y khoa)**:
   - **Lớp 1 — AI Decomposer (`/api/analyze-dish`)**: Tách bất kỳ món ăn nào người dùng nhập thành nguyên liệu, định lượng và hướng dẫn nấu (hỗ trợ Google Gemini, OpenAI, OpenRouter qua biến môi trường máy chủ + kho món Việt Demo Offline).
   - **Lớp 2 — Bộ luật Y khoa & Tương tác Thuốc xác định (`src/lib/medical/`)**: Kiểm duyệt độc lập với AI trên **7 bệnh nền mạn tính**, **6 nhóm thuốc kê đơn** (*Statin, Amlodipine, Metformin, Warfarin, Losartan/Enalapril, Allopurinol*) và **dị ứng cá nhân**, trích dẫn trực tiếp WHO, ADA, AHA, KDIGO, NKF, ACR, FDA & Viện Dinh dưỡng Quốc gia.
2. **Mô phỏng định lượng Trước → Sau & Đồng hồ Ngân sách Ngày (`/diary`)**:
   - Tính định lượng `mg Natri`, `g Đường tự do`, `mg Kali`, `mg Purin`, `g Mỡ bão hòa` và `kcal` từ Bảng thành phần thực phẩm Việt Nam — thấy ngay % rủi ro giảm trực tiếp khi gạt công tắc thay thế nguyên liệu.
   - Ghi bữa Sáng/Trưa/Tối vào **Ngân sách dinh dưỡng ngày**, cảnh báo vượt trần WHO/KDIGO và in **Phiếu báo cáo tái khám 7 ngày (Print/PDF)**.
3. **Máy soi Nhãn thực phẩm, Phụ gia E-number & Mã vạch (`/scanner`)**:
   - Bắt 15 tên đường ẩn (`HFCS`, `maltodextrin`, `dextrose`...), phụ gia Phốt-pho vô cơ (`E338–E452 / INS 451–452`) cho suy thận, chất điều vị Purin (`E627/E631`) cho Gout, hỗ trợ tra mã vạch miễn phí (Open Food Facts) và đọc ảnh nhãn (AI Vision).
4. **Hồ sơ Gia đình nhiều thành viên & Mâm cơm cả nhà**:
   - Bật lọc chung cho nhiều người trong nhà (VD: *Bố Tiểu đường + Statin* & *Mẹ Gout*), gắn rõ từng nguyên liệu kỵ ai, chỉ rõ **Điểm tách nồi** và gộp 1 danh sách đi chợ duy nhất (**Google Shopping VN, Farmers Market, Organica, Tiki, Chợ sáng + Gửi Zalo**).

## Chạy dự án cục bộ

```bash
npm install
cp .env.example .env.local   # Tùy chọn: điền GEMINI_API_KEY để dùng Live AI
npm run dev
```

## Kiểm thử & Build

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```
