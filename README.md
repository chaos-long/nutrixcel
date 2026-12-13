# NutriXcel

Ứng dụng web sàng lọc nguyên liệu nấu ăn và nhãn thực phẩm theo bệnh nền mạn tính, thuốc kê đơn và dị ứng cá nhân.

Bản chạy trực tuyến: https://chaos-long.github.io/Website-for-meal-planning/

Thay vì đề xuất thực đơn cố định, người dùng tự chọn món muốn nấu hoặc nhập bảng thành phần thực phẩm đóng gói. Hệ thống tách biệt lớp AI phân tích văn bản khỏi bộ luật dinh dưỡng xác định có trích dẫn nguồn (WHO, ADA, AHA, KDIGO, NKF, ACR, FDA và Viện Dinh dưỡng Quốc gia).

## Chức năng chính

- **Kiểm duyệt món ăn (`/`)**: Nhập tên món và số khẩu phần để tách nguyên liệu, hướng dẫn nấu và phân loại thành phần theo 3 mức (Chặn, Hạn chế, An toàn) kèm gợi ý thay thế.
- **Mô phỏng dinh dưỡng & tách nồi**: Ước tính Natri, Đường tự do, Kali, Purin, Mỡ bão hòa và Calo trước/sau khi thay nguyên liệu; gợi ý bước tách riêng phần ăn cho người bệnh khi nấu chung cho cả nhà.
- **Tương tác thuốc - thực phẩm**: Kiểm tra 6 nhóm thuốc điều trị mạn tính phổ biến (Statin, chẹn kênh Canxi, Metformin, Warfarin/Sintrom, ACEi/ARB, Allopurinol).
- **Hồ sơ gia đình & BMI (`/profile`)**: Lưu nhiều thành viên trong gia đình để lọc chung một bữa ăn, quản lý dị ứng và tính BMI chuẩn châu Á (IDI & WPRO), BMR/TDEE.
- **Soi nhãn thực phẩm (`/scanner`)**: Quét phụ gia E-number/INS (phốt-pho vô cơ E338-E452, chất điều vị purin E627/E631, đường ẩn HFCS/maltodextrin) qua dán văn bản, tra mã vạch Open Food Facts hoặc đọc ảnh nhãn.
- **Nhật ký ngân sách ngày (`/diary`)**: Cộng dồn chỉ số ăn uống trong ngày so với trần an toàn theo bệnh nền, theo dõi 7 ngày và in báo cáo mang đi tái khám.
- **Đi chợ & mâm cơm**: Gộp tối đa 4 món trong một bữa để cảnh báo cộng dồn và tổng hợp danh sách mua hàng an toàn (Google Shopping VN, Farmers Market, Organica, Tiki, chế độ đi chợ sáng theo quầy, chia sẻ Zalo và xuất ảnh PNG).
- **Nguồn y khoa (`/medical-sources`)**: Liệt kê toàn bộ quy tắc chặn/cảnh báo và đường dẫn tới tài liệu tham chiếu.

## Công nghệ

- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS v4, Radix UI (shadcn/ui), Zod
- Vitest

## Cài đặt và chạy cục bộ

Yêu cầu Node.js >= 20.

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`.

### Cấu hình AI API (tùy chọn)

Khi không có API key, ứng dụng chạy chế độ Demo Offline với bộ món Việt và nhãn sản phẩm mẫu. Để tách nguyên liệu cho món ăn bất kỳ hoặc đọc ảnh nhãn bằng AI Vision, tạo tệp `.env.local` từ `.env.example`:

```bash
cp .env.example .env.local
```

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Cũng hỗ trợ `openai` (`OPENAI_API_KEY`) và `openrouter` (`OPENROUTER_API_KEY`), hoặc nhập key trực tiếp trong mục Cài đặt AI trên giao diện (chỉ lưu trong trình duyệt).

## Kiểm thử và build

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

## Cấu trúc mã nguồn

```text
src/
├── app/
│   ├── page.tsx                  # Khám phá & kiểm duyệt món ăn
│   ├── scanner/page.tsx          # Soi nhãn phụ gia & mã vạch
│   ├── diary/page.tsx            # Ngân sách ngày & báo cáo 7 ngày
│   ├── profile/page.tsx          # Hồ sơ gia đình, bệnh nền, thuốc & BMI
│   ├── medical-sources/page.tsx  # Toàn bộ bộ luật & nguồn trích dẫn
│   └── api/
│       ├── analyze-dish/route.ts # Tách món ăn qua AI / Demo + chạy Guardrail
│       └── scan-label/route.ts   # Tra mã vạch Open Food Facts & AI Vision OCR
├── components/                   # Giao diện phân theo tính năng & UI primitives
├── hooks/                        # Quản lý trạng thái hồ sơ gia đình & nhật ký
└── lib/
    ├── medical/                  # Luật bệnh nền, tương tác thuốc, phụ gia, mâm cơm
    ├── nutrition/                # Bảng thành phần thực phẩm VN & bộ ước tính
    ├── ai/                       # Prompt, schema và adapter đa nhà cung cấp AI
    └── shopping/                 # Lọc giỏ hàng sạch, link tìm mua & xuất PNG
tests/                            # Bộ unit test Vitest
```

## Lưu ý y khoa

Thông tin trên NutriXcel chỉ mang tính hỗ trợ sàng lọc và phòng ngừa dựa trên khuyến nghị dinh dưỡng cộng đồng, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ.
