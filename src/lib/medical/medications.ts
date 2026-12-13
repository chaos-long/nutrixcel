import type {
  MedicationDefinition,
  MedicationId,
  MedicationInteractionRule,
} from "./types";

export const MEDICATIONS_LIST: MedicationDefinition[] = [
  {
    id: "statin",
    name: "Statin hạ mỡ máu",
    shortName: "Statin (mỡ máu)",
    examples: "Atorvastatin, Simvastatin, Lovastatin",
    usedFor: "Mỡ máu cao / Tim mạch",
    summary: "Chặn bưởi và nước ép bưởi do nguy cơ tăng độc tính cơ & gan.",
    citationIds: ["fda_grapefruit"],
  },
  {
    id: "ccb",
    name: "Chẹn kênh Canxi (Huyết áp)",
    shortName: "Amlodipine / Nifedipine",
    examples: "Amlodipine, Nifedipine, Felodipine",
    usedFor: "Cao huyết áp",
    summary: "Chặn bưởi do nguy cơ làm thuốc tích tụ gây tụt huyết áp đột ngột.",
    citationIds: ["fda_grapefruit"],
  },
  {
    id: "metformin",
    name: "Metformin (Tiểu đường)",
    shortName: "Metformin",
    examples: "Glucophage, Metformin 500/850/1000mg",
    usedFor: "Đái tháo đường type 2",
    summary: "Chặn rượu bia do nguy cơ nhiễm toan lactic và hạ đường huyết muộn.",
    citationIds: ["fda_metformin"],
  },
  {
    id: "warfarin",
    name: "Thuốc chống đông máu",
    shortName: "Warfarin / Sintrom",
    examples: "Warfarin, Acenocoumarol (Sintrom)",
    usedFor: "Rung nhĩ, van tim, huyết khối",
    summary:
      "Cảnh báo rau lá xanh đậm giàu Vitamin K (cần giữ lượng ăn đều đặn) và tỏi/gừng liều cao.",
    citationIds: ["aha_warfarin"],
  },
  {
    id: "acei_arb",
    name: "Huyết áp ACEi / ARB",
    shortName: "Losartan / Enalapril",
    examples: "Losartan, Valsartan, Telmisartan, Enalapril, Perindopril",
    usedFor: "Cao huyết áp / Bảo vệ thận",
    summary: "Cảnh báo thực phẩm rất giàu Kali và muối thay thế chứa Kali (KCl).",
    citationIds: ["kdigo_acei_k"],
  },
  {
    id: "allopurinol",
    name: "Thuốc hạ axit uric",
    shortName: "Allopurinol / Febuxostat",
    examples: "Allopurinol, Febuxostat",
    usedFor: "Bệnh Gout",
    summary: "Chặn rượu bia làm giảm hiệu lực thuốc và kích phát cơn gout cấp.",
    citationIds: ["acr_2020"],
  },
];

export const MEDICATIONS_MAP: Record<MedicationId, MedicationDefinition> =
  MEDICATIONS_LIST.reduce(
    (acc, med) => {
      acc[med.id] = med;
      return acc;
    },
    {} as Record<MedicationId, MedicationDefinition>
  );

export const MEDICATION_INTERACTION_RULES: MedicationInteractionRule[] = [
  {
    id: "med-statin-grapefruit",
    medicationId: "statin",
    severity: "blocked",
    title: "TƯƠNG TÁC THUỐC NGUY HIỂM: Bưởi làm tăng nồng độ Statin",
    keywords: [
      "buoi nam roi",
      "buoi da xanh",
      "buoi dien",
      "goi buoi",
      "nuoc ep buoi",
      "grapefruit",
    ],
    exactDiacriticKeywords: ["bưởi"],
    riskTags: ["grapefruit_cyp3a4"],
    mechanism:
      "Hoạt chất furanocoumarin trong bưởi ức chế enzym CYP3A4 tại ruột non, khiến thuốc Statin không được chuyển hóa đúng mức và tích tụ trong máu, tăng nguy cơ đau/tiêu cơ vân và tổn thương gan.",
    actionableAdvice:
      "Loại bỏ hoàn toàn bưởi (kể cả gỏi bưởi hay nước ép bưởi) trong suốt thời gian đang dùng nhóm Statin nhạy CYP3A4.",
    substitute: {
      name: "Dưa leo giòn hoặc táo xanh / thanh long trắng",
      purchaseQuery: "dưa leo tươi",
      ratioHint: "Thay phần tép bưởi trong gỏi bằng dưa leo bỏ ruột hoặc táo xanh thái sợi",
      cookingTip:
        "Táo xanh hoặc dưa leo tạo độ giòn và vị thanh mát cho món gỏi mà hoàn toàn không tương tác enzym thuốc.",
    },
    citationId: "fda_grapefruit",
  },
  {
    id: "med-ccb-grapefruit",
    medicationId: "ccb",
    severity: "blocked",
    title: "TƯƠNG TÁC THUỐC: Bưởi gây nguy cơ tụt huyết áp với chẹn kênh Canxi",
    keywords: [
      "buoi nam roi",
      "buoi da xanh",
      "buoi dien",
      "goi buoi",
      "nuoc ep buoi",
      "grapefruit",
    ],
    exactDiacriticKeywords: ["bưởi"],
    riskTags: ["grapefruit_cyp3a4"],
    mechanism:
      "Bưởi ức chế chuyển hóa các thuốc hạ áp nhóm chẹn kênh Canxi (Nifedipine, Felodipine, Amlodipine), làm tăng quá mức nồng độ thuốc, dễ gây choáng váng, tim đập nhanh hoặc tụt huyết áp.",
    actionableAdvice:
      "Không ăn bưởi hoặc món trộn có bưởi khi đang dùng thuốc hạ huyết áp chẹn kênh Canxi.",
    substitute: {
      name: "Dưa leo giòn hoặc củ sắn (củ đậu)",
      purchaseQuery: "dưa leo tươi",
      ratioHint: "Thay thế 1:1 trong các món gỏi",
      cookingTip: "Cắt sợi dưa leo bỏ hạt giúp giữ vị giòn mát an toàn tuyệt đối.",
    },
    citationId: "fda_grapefruit",
  },
  {
    id: "med-metformin-alcohol",
    medicationId: "metformin",
    severity: "blocked",
    title: "TƯƠNG TÁC THUỐC: Rượu bia làm tăng nguy cơ nhiễm toan lactic với Metformin",
    keywords: ["ruou trang", "ruou vang", "ruou mai que lo", "bia hoi"],
    exactDiacriticKeywords: ["rượu", "bia"],
    excludeKeywords: ["giam tao"],
    riskTags: ["alcohol"],
    mechanism:
      "Cồn kết hợp với Metformin ức chế tân tạo glucose ở gan và làm tăng tích tụ axit lactic, gây nguy cơ nhiễm toan lactic và hạ đường huyết nặng.",
    actionableAdvice:
      "Loại bỏ rượu/bia dùng để ướp thịt, hấp cá hay nấu sốt khi đang uống Metformin.",
    substitute: {
      name: "Gừng tươi đập dập + hành tím (khử mùi tanh không dùng rượu)",
      purchaseQuery: "gừng tươi",
      ratioHint: "Thay rượu nấu ăn bằng 1 nhánh gừng tươi",
      cookingTip: "Dùng gừng và sả khử mùi tanh thịt cá hiệu quả mà không cần rượu trắng.",
    },
    citationId: "fda_metformin",
  },
  {
    id: "med-warfarin-vitk",
    medicationId: "warfarin",
    severity: "caution",
    title: "TƯƠNG TÁC THUỐC: Rau lá xanh đậm giàu Vitamin K ảnh hưởng chỉ số INR",
    keywords: [
      "rau muong",
      "cai bo xoi",
      "rau bina",
      "bong cai xanh",
      "sup lo xanh",
      "rau ngot",
      "cai xoan",
      "cai be xanh",
      "rau den",
      "cai thia",
    ],
    riskTags: ["high_vitamin_k"],
    mechanism:
      "Vitamin K đối kháng trực tiếp với cơ chế chống đông của Warfarin/Sintrom. Ăn tăng đột biến một lượng lớn rau xanh đậm có thể làm giảm tác dụng chống đông (giảm INR).",
    actionableAdvice:
      "KHÔNG cần kiêng tuyệt đối, nhưng chỉ ăn một khẩu phần nhỏ ổn định mỗi ngày và tránh thay đổi lượng rau lá xanh đột ngột so với thói quen thường ngày.",
    citationId: "aha_warfarin",
  },
  {
    id: "med-acei-potassium",
    medicationId: "acei_arb",
    severity: "caution",
    title: "TƯƠNG TÁC THUỐC: Nguy cơ tăng Kali máu khi uống Losartan / Enalapril",
    keywords: [
      "nuoc dua",
      "khoai tay",
      "khoai lang",
      "rau muong",
      "ca chua",
      "qua bo",
      "trai bo",
      "muoi kali",
      "chuoi chin",
    ],
    exactDiacriticKeywords: ["chuối"],
    excludeKeywords: ["bo lat", "bo dong vat"],
    riskTags: ["high_potassium"],
    mechanism:
      "Nhóm thuốc ACEi/ARB làm giảm bài tiết Kali qua thận. Nạp nhiều thực phẩm siêu giàu Kali trong cùng bữa (hoặc dùng muối ăn kiêng gốc Kali Clorua) có thể làm Kali máu tăng cao.",
    actionableAdvice:
      "Hạn chế dùng nhiều thực phẩm giàu Kali cùng lúc, luộc sơ rau củ bỏ nước đầu và tuyệt đối không dùng muối thay thế chứa KCl.",
    citationId: "kdigo_acei_k",
  },
  {
    id: "med-allopurinol-alcohol",
    medicationId: "allopurinol",
    severity: "blocked",
    title: "TƯƠNG TÁC THUỐC: Rượu bia làm giảm hiệu quả thuốc hạ axit uric",
    keywords: ["ruou trang", "ruou vang", "ruou mai que lo"],
    exactDiacriticKeywords: ["rượu", "bia"],
    riskTags: ["alcohol"],
    mechanism:
      "Cồn làm giảm hiệu lực hạ axit uric của Allopurinol/Febuxostat và tăng sản sinh lactat cạnh tranh đào thải urat ở thận.",
    actionableAdvice:
      "Bỏ hoàn toàn rượu/bia khỏi công thức ướp hoặc hấp món ăn.",
    substitute: {
      name: "Gừng, sả hoặc nước lọc nấu cùng hành tây",
      purchaseQuery: "gừng tươi sả cây",
      ratioHint: "Dùng gừng sả thay rượu nấu ăn",
      cookingTip: "Hấp cách thủy với sả gừng giúp thịt cá thơm ngọt tự nhiên.",
    },
    citationId: "acr_2020",
  },
];
