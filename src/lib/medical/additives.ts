import type { ConditionId, MedicationId } from "./types";

export interface AdditiveRule {
  id: string;
  codeLabel: string;
  title: string;
  category:
    | "inorganic_phosphate"
    | "purine_enhancer"
    | "hidden_sugar"
    | "hidden_sodium"
    | "trans_sat_fat"
    | "potassium_additive";
  targetConditions: ConditionId[];
  targetMedications?: MedicationId[];
  severity: "blocked" | "caution";
  /** Matched accent-insensitively on token boundaries or exact additive codes */
  patterns: string[];
  mechanism: string;
  advice: string;
  citationId: string;
}

export const ADDITIVE_RULES: AdditiveRule[] = [
  {
    id: "add-inorganic-phosphate",
    codeLabel: "E338–E452 / INS 451–452",
    title: "Phụ gia Phốt-pho vô cơ (Cực độc với Suy thận mạn)",
    category: "inorganic_phosphate",
    targetConditions: ["ckd"],
    severity: "blocked",
    patterns: [
      "e338",
      "e339",
      "e340",
      "e341",
      "e450",
      "e451",
      "e452",
      "ins 338",
      "ins 339",
      "ins 450",
      "ins 451",
      "ins 451i",
      "ins 452",
      "ins 452i",
      "451i",
      "452i",
      "triphosphat",
      "polyphosphat",
      "diphosphat",
      "natri photphat",
      "sodium phosphate",
      "axit phosphoric",
      "phosphoric acid",
    ],
    mechanism:
      "Phụ gia phốt-pho vô cơ (chất ổn định/giữ nước trong xúc xích, mì gói, nước ngọt) được ruột hấp thu tới 90–100%, làm tăng phốt-pho máu nhanh và thúc đẩy vôi hóa mạch máu ở người suy thận.",
    advice:
      "Tránh mua sản phẩm đóng gói có mã E338–E341 hoặc E450–E452 / INS 451–452.",
    citationId: "kdigo_2024",
  },
  {
    id: "add-purine-nucleotides",
    codeLabel: "E627 / E631 / E635",
    title: "Chất điều vị gốc Purin (Kích phát cơn Gout cấp)",
    category: "purine_enhancer",
    targetConditions: ["gout"],
    targetMedications: ["allopurinol"],
    severity: "blocked",
    patterns: [
      "e627",
      "e631",
      "e635",
      "ins 627",
      "ins 631",
      "ins 635",
      "627",
      "631",
      "635",
      "disodium guanylate",
      "disodium inosinate",
      "dinatri guanylat",
      "dinatri inosinat",
      "chiet xuat nam men",
      "yeast extract",
    ],
    mechanism:
      "Disodium guanylate (E627) và Disodium inosinate (E631) là dẫn xuất ribonucleotide chuyển hóa trực tiếp thành axit uric trong cơ thể, dễ gây bùng phát cơn đau gout cấp.",
    advice:
      "Tránh các gói gia vị mì ăn liền, snack và hạt nêm công nghiệp chứa mã 627, 631, 635 hoặc chiết xuất nấm men.",
    citationId: "acr_2020",
  },
  {
    id: "add-hidden-sugars",
    codeLabel: "Đường ẩn (HFCS / Maltodextrin)",
    title: "Đường bổ sung ẩn dưới tên hóa học (Tăng đường huyết nhanh)",
    category: "hidden_sugar",
    targetConditions: ["diabetes", "fatty_liver"],
    severity: "blocked",
    patterns: [
      "hfcs",
      "high fructose corn syrup",
      "siro bap",
      "siro ngo",
      "siro duong",
      "siro glucose",
      "glucose syrup",
      "maltodextrin",
      "dextrose",
      "sucrose",
      "fructose",
      "maltose",
      "duong nghich dao",
      "invert sugar",
      "mat ri duong",
      "duong tinh luyen",
      "duong mia",
      "duong cat",
    ],
    mechanism:
      "Maltodextrin thậm chí có chỉ số đường huyết (GI ~85–105) cao hơn cả đường trắng, còn HFCS/fructose tự do kích hoạt tổng hợp mỡ gan rất mạnh.",
    advice:
      "Đừng chỉ nhìn dòng 'ít đường' ở mặt trước bao bì — hãy tránh sản phẩm chứa siro bắp, maltodextrin, dextrose hoặc sucrose.",
    citationId: "ada_2025",
  },
  {
    id: "add-potassium-chloride",
    codeLabel: "E508 / INS 508 (KCl)",
    title: "Muối Kali Clorua thay thế (Nguy cơ tăng Kali máu)",
    category: "potassium_additive",
    targetConditions: ["ckd"],
    targetMedications: ["acei_arb"],
    severity: "blocked",
    patterns: [
      "e508",
      "ins 508",
      "kali clorua",
      "potassium chloride",
      "muoi kali",
      "kcl",
    ],
    mechanism:
      "Nhiều sản phẩm ghi 'giảm muối / ít natri' thay muối ăn bằng Kali Clorua (E508), gây tăng Kali máu nguy hiểm cho người suy thận mạn hoặc đang dùng thuốc huyết áp ACEi/ARB.",
    advice:
      "Kiểm tra kỹ sản phẩm giảm muối: tránh loại dùng Kali Clorua (E508).",
    citationId: "kdigo_acei_k",
  },
  {
    id: "add-hidden-sodium",
    codeLabel: "E621 / E250 / E211 (Natri ẩn)",
    title: "Phụ gia chứa Natri & Nitrit bảo quản",
    category: "hidden_sodium",
    targetConditions: ["hypertension", "ckd"],
    severity: "caution",
    patterns: [
      "e621",
      "ins 621",
      "monosodium glutamate",
      "bot ngot",
      "mi chinh",
      "e250",
      "ins 250",
      "natri nitrit",
      "sodium nitrite",
      "e211",
      "ins 211",
      "natri benzoat",
      "sodium benzoate",
      "e500",
      "ins 500",
      "muoi i ot",
      "muoi tinh",
    ],
    mechanism:
      "Các phụ gia muối natri (bột ngọt E621, chất bảo quản E211/E250, bột nở E500) âm thầm cộng dồn tổng lượng natri dù sản phẩm không có vị mặn gắt.",
    advice:
      "Kiểm tra dòng Natri (Sodium) trong bảng dinh dưỡng; tránh sản phẩm vượt 600 mg Natri/100g.",
    citationId: "who_sodium",
  },
  {
    id: "add-hidden-trans-sat-fat",
    codeLabel: "Chất béo bão hòa / Trans fat ẩn",
    title: "Dầu cọ tinh luyện, Shortening hoặc Chất béo chuyển hóa",
    category: "trans_sat_fat",
    targetConditions: ["dyslipidemia", "fatty_liver"],
    severity: "blocked",
    patterns: [
      "shortening",
      "dau co tinh luyen",
      "dau co",
      "palm oil",
      "hydro hoa mot phan",
      "partially hydrogenated",
      "bot kem beo thuc vat",
      "non dairy creamer",
      "trans fat",
      "chat beo chuyen hoa",
      "mo dong vat",
    ],
    mechanism:
      "Dầu cọ chứa ~50% chất béo bão hòa, còn dầu hydro hóa một phần / bột kem béo thực vật chứa trans fat làm tăng mạnh LDL-Cholesterol và mỡ gan.",
    advice:
      "Ưu tiên sản phẩm dùng dầu ô-liu, dầu hướng dương hoặc không chứa shortening / bột kem béo.",
    citationId: "aha_dash",
  },
];

export interface SamplePackagedProduct {
  id: string;
  productName: string;
  category: string;
  barcode: string;
  ingredientsText: string;
  nutritionPer100g: {
    caloriesKcal?: number;
    sodiumMg?: number;
    sugarG?: number;
    saturatedFatG?: number;
  };
}

export const SAMPLE_VN_LABELS: SamplePackagedProduct[] = [
  {
    id: "sample-noodle",
    productName: "Mì ăn liền vị tôm chua cay (gói 75g)",
    category: "Thực phẩm ăn liền",
    barcode: "8934563138165",
    ingredientsText:
      "Bột mì, dầu cọ tinh luyện, tinh bột khoai mì, muối tinh, đường tinh luyện, chất ổn định (INS 451i, INS 452i), chất điều vị (E621, E627, E631), bột tôm (1.2%), ớt bột, nước mắm.",
    nutritionPer100g: {
      caloriesKcal: 458,
      sodiumMg: 2150,
      sugarG: 6.5,
      saturatedFatG: 9.8,
    },
  },
  {
    id: "sample-sausage",
    productName: "Xúc xích tiệt trùng ăn liền (gói 4 cây)",
    category: "Thịt chế biến sẵn",
    barcode: "8934673100123",
    ingredientsText:
      "Thịt heo, mỡ heo, nước, tinh bột biến tính, đạm đậu nành, muối ăn, đường cát, chất giữ ẩm (E450, E451, E452), chất điều vị (INS 621, INS 631), chất bảo quản (E250 - natri nitrit).",
    nutritionPer100g: {
      caloriesKcal: 265,
      sodiumMg: 1120,
      sugarG: 3.2,
      saturatedFatG: 7.4,
    },
  },
  {
    id: "sample-yogurt-drink",
    productName: "Sữa chua uống hương cam có đường",
    category: "Đồ uống đóng chai",
    barcode: "8934673500112",
    ingredientsText:
      "Nước, sữa bột tách béo, đường tinh luyện, siro bắp giàu fructose (HFCS), maltodextrin, chất ổn định (E440), hương cam tổng hợp, men Streptococcus thermophilus.",
    nutritionPer100g: {
      caloriesKcal: 78,
      sodiumMg: 42,
      sugarG: 16.5,
      saturatedFatG: 0.4,
    },
  },
  {
    id: "sample-grapefruit-juice",
    productName: "Nước ép bưởi đóng hộp 100%",
    category: "Nước ép trái cây",
    barcode: "8935001712345",
    ingredientsText:
      "Nước ép bưởi cô đặc hoàn nguyên (95%), đường mía tự nhiên, axit citric (E330), vitamin C.",
    nutritionPer100g: {
      caloriesKcal: 48,
      sodiumMg: 10,
      sugarG: 11.2,
      saturatedFatG: 0,
    },
  },
  {
    id: "sample-oats",
    productName: "Yến mạch cán dẹt nguyên hạt 100%",
    category: "Ngũ cốc nguyên cám",
    barcode: "8936012345678",
    ingredientsText: "100% yến mạch nguyên cám cán dẹt (không thêm đường, không phụ gia).",
    nutritionPer100g: {
      caloriesKcal: 375,
      sodiumMg: 4,
      sugarG: 0.9,
      saturatedFatG: 1.2,
    },
  },
];
