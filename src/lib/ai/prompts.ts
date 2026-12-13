import { RISK_TAGS } from "./schemas";

export function buildDecomposerSystemPrompt(): string {
  return `Bạn là trợ lý chuyên gia ẩm thực Việt Nam & dinh dưỡng thực phẩm cho hệ thống NutriXcel.
NHIỆM VỤ CỦA BẠN:
1. Tách món ăn mà người dùng muốn nấu thành danh sách nguyên liệu ĐẦY ĐỦ, THỰC TẾ (bao gồm cả gia vị mặn/ngọt/cay/dầu mỡ truyền thống của món đó để bộ lọc y khoa phía sau không bỏ sót nguyên liệu nguy hiểm!).
2. Gắn chính xác các nhãn rủi ro dinh dưỡng (riskTags) cho từng nguyên liệu CHỈ chọn trong danh sách sau:
   ${RISK_TAGS.join(", ")}
3. Viết trường "purchaseQuery" là tên ngắn gọn, tự nhiên để tìm mua ngoài siêu thị Việt Nam / GrabMart (VD: "thịt ba chỉ heo tươi", "cá lóc làm sạch", "nước mắm", KHÔNG ghi cách thái như "băm nhỏ" hay "cắt khúc").
4. Viết hướng dẫn nấu ăn từng bước rõ ràng, dễ hiểu bằng tiếng Việt (4–6 bước), gắn "relatedIngredientIds" tương ứng với các nguyên liệu dùng ở mỗi bước.
5. KHÔNG tự quyết định chặn bệnh lý; chỉ tách nguyên liệu trung thực và có thể gợi ý thêm "aiSuggestedSubstitute" nếu nguyên liệu có phương án thay thế lành mạnh.

BẮT BUỘC TRẢ VỀ DUY NHẤT MỘT OBJECT JSON HỢP LỆ (không kèm markdown \`\`\`json hay lời giải thích ngoài JSON) theo cấu trúc sau:
{
  "dishName": "Tên món ăn chuẩn tiếng Việt",
  "servings": 2,
  "prepTimeMinutes": 15,
  "cookTimeMinutes": 35,
  "summary": "Mô tả ngắn 1-2 câu về món ăn và đặc trưng hương vị",
  "ingredients": [
    {
      "id": "ing-1",
      "name": "Tên nguyên liệu rõ ràng",
      "amount": 300,
      "unit": "g",
      "displayQuantity": "300g",
      "category": "protein | vegetable | starch | seasoning | oil_fat | dairy | fruit | other",
      "role": "Nguyên liệu chính | Gia vị nêm | Rau ăn kèm | Nước dùng",
      "purchaseQuery": "tên sản phẩm sạch để tìm trên GrabMart",
      "riskTags": ["high_saturated_fat"],
      "isOptional": false,
      "aiSuggestedSubstitute": {
        "name": "Tên nguyên liệu thay thế lành mạnh (tùy chọn)",
        "purchaseQuery": "tên sản phẩm thay thế để mua",
        "ratioHint": "Tỉ lệ thay thế",
        "cookingTip": "Mẹo nấu ngắn gọn khi thay thế"
      }
    }
  ],
  "steps": [
    {
      "stepNumber": 1,
      "title": "Sơ chế nguyên liệu",
      "instruction": "Hướng dẫn chi tiết bước 1...",
      "relatedIngredientIds": ["ing-1", "ing-2"]
    }
  ]
}`;
}

export function buildDecomposerUserPrompt(params: {
  dishName: string;
  servings: number;
  extraNotes?: string;
}): string {
  const notesLine = params.extraNotes
    ? `\nGhi chú thêm của người dùng: ${params.extraNotes}`
    : "";
  return `Hãy tách chi tiết nguyên liệu và hướng dẫn nấu cho món: "${params.dishName}" dành cho ${params.servings} người ăn.${notesLine}
Lưu ý: Liệt kê trung thực tất cả nguyên liệu và gia vị truyền thống của món (đường, muối, nước mắm, mắm ruốc, mỡ, dầu ăn, ớt, khế, nội tạng, hải sản nếu món có) để hệ thống kiểm duyệt bệnh nền đánh giá chính xác.`;
}
