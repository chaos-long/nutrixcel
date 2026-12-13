import type {
  ConditionDefinition,
  ConditionId,
  MedicalCitation,
} from "./types";

export const MEDICAL_DISCLAIMER =
  "NutriXcel đóng vai trò lá chắn sàng lọc nguyên liệu tham khảo dựa trên khuyến nghị dinh dưỡng cộng đồng (WHO, ADA, AHA, KDIGO, ACR, Bộ Y tế VN). Công cụ KHÔNG thay thế chẩn đoán, đơn thuốc hay thực đơn điều trị cá nhân hóa của bác sĩ chuyên khoa.";

export const CITATIONS: Record<string, MedicalCitation> = {
  ada_2025: {
    id: "ada_2025",
    organization: "American Diabetes Association (ADA)",
    shortLabel: "ADA 2025",
    title: "Standards of Care in Diabetes — Facilitating Positive Health Behaviors & Nutrition Therapy",
    year: "2025",
    url: "https://diabetesjournals.org/care",
    keyThreshold:
      "Hạn chế tối đa đường bổ sung & đồ uống có đường; ưu tiên tinh bột giàu chất xơ, chỉ số đường huyết (GI) thấp.",
  },
  who_sodium: {
    id: "who_sodium",
    organization: "World Health Organization (WHO)",
    shortLabel: "WHO Sodium",
    title: "Sodium reduction — Global dietary recommendation for adults",
    year: "2023",
    url: "https://www.who.int/news-room/fact-sheets/detail/sodium-reduction",
    keyThreshold:
      "Dưới 2.000 mg natri/ngày (tương đương dưới 5 g muối ăn — chưa tới 1 thìa cà phê muối/ngày).",
  },
  aha_dash: {
    id: "aha_dash",
    organization: "American Heart Association (AHA)",
    shortLabel: "AHA / DASH",
    title: "Dietary Approaches to Stop Hypertension (DASH) & Cardiovascular Nutrition Guidelines",
    year: "2024",
    url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium",
    keyThreshold:
      "Mục tiêu lý tưởng ≤ 1.500 mg natri/ngày với người tăng huyết áp; chất béo bão hòa < 5–6% tổng năng lượng.",
  },
  kdigo_2024: {
    id: "kdigo_2024",
    organization: "KDIGO (Kidney Disease: Improving Global Outcomes)",
    shortLabel: "KDIGO 2024",
    title: "Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
    year: "2024",
    url: "https://kdigo.org/guidelines/ckd-evaluation-and-management/",
    keyThreshold:
      "Natri < 2g/ngày; tránh phụ gia phốt-pho vô cơ (đồ hộp, thịt chế biến); kiểm soát kali và đạm (0.8g/kg/ngày ở CKD G3–G5 chưa lọc máu).",
  },
  nkf_starfruit: {
    id: "nkf_starfruit",
    organization: "National Kidney Foundation (NKF)",
    shortLabel: "NKF Safety Alert",
    title: "Why You Should Avoid Eating Starfruit if You Have Kidney Disease",
    year: "2024",
    url: "https://www.kidney.org/kidney-topics/why-you-should-avoid-eating-starfruit",
    keyThreshold:
      "Chống chỉ định tuyệt đối quả khế ở người bệnh thận do độc tố thần kinh caramboxin và oxalat cao không được thận thải trừ.",
  },
  acr_2020: {
    id: "acr_2020",
    organization: "American College of Rheumatology (ACR)",
    shortLabel: "ACR Gout",
    title: "Guideline for the Management of Gout — Lifestyle & Dietary Recommendations",
    year: "2020",
    url: "https://rheumatology.org/gout-guideline",
    keyThreshold:
      "Hạn chế/tránh thực phẩm giàu purin (nội tạng, hải sản có vỏ, cá trích/cá cơm, nước hầm xương đặc) và rượu bia để giảm cơn gout cấp.",
  },
  acg_gastritis: {
    id: "acg_gastritis",
    organization: "Bộ Y tế VN & American College of Gastroenterology (ACG)",
    shortLabel: "Bộ Y tế / ACG",
    title: "Hướng dẫn dinh dưỡng và chăm sóc người bệnh viêm loét dạ dày - tá tràng",
    year: "2023",
    url: "https://gi.org/topics/peptic-ulcer-disease/",
    keyThreshold:
      "Tránh chất kích thích niêm mạc dạ dày (ớt cay, rượu bia, giấm chua gắt, đồ muối chua, đồ chiên rán nhiều dầu mỡ).",
  },
  easl_masld: {
    id: "easl_masld",
    organization: "EASL / EASD / EASO",
    shortLabel: "EASL MASLD 2024",
    title: "Clinical Practice Guidelines on the Management of Metabolic Dysfunction-Associated Steatotic Liver Disease (MASLD)",
    year: "2024",
    url: "https://easl.eu/resources/clinical-practice-guidelines/",
    keyThreshold:
      "Tránh rượu bia, cắt giảm đường bổ sung/fructose và chất béo bão hòa; ưu tiên mô hình ăn giàu rau xanh, cá và ngũ cốc nguyên hạt.",
  },
  nin_vn: {
    id: "nin_vn",
    organization: "Viện Dinh dưỡng Quốc gia — Bộ Y tế Việt Nam",
    shortLabel: "Viện Dinh dưỡng VN",
    title: "Khuyến nghị dinh dưỡng cho người Việt Nam & chế độ ăn bệnh lý mạn tính",
    year: "2024",
    url: "https://viendinhduong.vn/",
    keyThreshold:
      "Giảm mặn (dưới 5g muối/ngày), giảm đường tự do, hạn chế mỡ động vật & phủ tạng, tăng rau xanh ít năng lượng.",
  },
  allergy_standard: {
    id: "allergy_standard",
    organization: "Hồ sơ dị ứng cá nhân (WHO / FAO Codex)",
    shortLabel: "Dị ứng cá nhân",
    title: "Nguyên tắc loại trừ tuyệt đối dị nguyên đã khai báo",
    year: "2024",
    url: "https://www.who.int/news-room/fact-sheets/detail/food-safety",
    keyThreshold:
      "Tránh tuyệt đối mọi thành phần khớp với dị nguyên người dùng đã ghi nhận để phòng phản ứng quá mẫn.",
  },
  fda_grapefruit: {
    id: "fda_grapefruit",
    organization: "U.S. Food and Drug Administration (FDA)",
    shortLabel: "FDA Drug–Food",
    title: "Grapefruit Juice and Some Drugs Don't Mix (CYP3A4 Inhibition)",
    year: "2024",
    url: "https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix",
    keyThreshold:
      "Bưởi (furanocoumarin) ức chế enzym CYP3A4 tại ruột, làm tăng nồng độ Statin và thuốc chẹn kênh Canxi trong máu lên gấp nhiều lần, gây nguy cơ tiêu cơ vân hoặc tụt huyết áp.",
  },
  fda_metformin: {
    id: "fda_metformin",
    organization: "U.S. FDA & American Diabetes Association",
    shortLabel: "FDA Metformin",
    title: "Metformin Boxed Warning — Alcohol & Lactic Acidosis Risk",
    year: "2024",
    url: "https://www.fda.gov/drugs/drug-safety-and-availability",
    keyThreshold:
      "Tránh rượu bia khi đang điều trị Metformin vì cồn làm tăng tác dụng chuyển hóa lactat và tăng nguy cơ nhiễm toan lactic, đồng thời dễ gây hạ đường huyết muộn.",
  },
  aha_warfarin: {
    id: "aha_warfarin",
    organization: "American Heart Association (AHA) & NIH",
    shortLabel: "AHA Warfarin",
    title: "A Patient's Guide to Taking Warfarin — Vitamin K & Dietary Consistency",
    year: "2024",
    url: "https://www.heart.org/en/health-topics/arrhythmia/prevention--treatment-of-arrhythmia/a-patients-guide-to-taking-warfarin",
    keyThreshold:
      "Giữ lượng Vitamin K ổn định giữa các ngày; không ăn đột ngột lượng lớn rau lá xanh đậm hoặc tỏi/gừng liều cao vì làm sai lệch chỉ số đông máu INR.",
  },
  kdigo_acei_k: {
    id: "kdigo_acei_k",
    organization: "KDIGO & ACC/AHA Hypertension Guidelines",
    shortLabel: "ACC/AHA & KDIGO",
    title: "Hyperkalemia Risk with ACE Inhibitors & ARBs",
    year: "2024",
    url: "https://kdigo.org/guidelines/",
    keyThreshold:
      "Thuốc ức chế men chuyển (ACEi) và chẹn thụ thể (ARB) làm giảm thải Kali qua thận; hạn chế nạp quá tải Kali từ nước dừa, chuối, khoai tây và tránh muối thay thế chứa KCl.",
  },
};

export const CONDITIONS_LIST: ConditionDefinition[] = [
  {
    id: "diabetes",
    name: "Đái tháo đường",
    shortName: "Tiểu đường",
    englishName: "Diabetes Mellitus",
    summary:
      "Chặn đường tinh luyện, sữa đặc, mật ong và cảnh báo tinh bột chỉ số đường huyết (GI) cao.",
    keyLimits: [
      "Loại bỏ đường bổ sung, nước màu đường đậm đặc, mật ong, sữa đặc có đường",
      "Kiểm soát khẩu phần gạo trắng, bún, phở trắng; ưu tiên gạo lứt & rau ăn trước",
    ],
    citationIds: ["ada_2025", "nin_vn"],
  },
  {
    id: "hypertension",
    name: "Cao huyết áp",
    shortName: "Cao huyết áp",
    englishName: "Hypertension",
    summary:
      "Chặn thực phẩm siêu mặn (mắm tôm, cá khô, dưa muối, đồ chế biến sẵn) và cảnh báo gia vị giàu natri.",
    keyLimits: [
      "Tổng natri < 2.000 mg/ngày (lý tưởng ≤ 1.500 mg, tương đương < 4–5 g muối)",
      "Thay bớt nước mắm/muối/hạt nêm bằng gừng, sả, hành, tỏi, chanh, tiêu",
    ],
    citationIds: ["who_sodium", "aha_dash", "nin_vn"],
  },
  {
    id: "ckd",
    name: "Suy thận mạn",
    shortName: "Suy thận mạn",
    englishName: "Chronic Kidney Disease (CKD)",
    summary:
      "Chặn tuyệt đối quả khế, đồ chế biến giàu phụ gia phốt-pho, mắm mặn; cảnh báo thực phẩm giàu kali & hướng dẫn luộc bỏ nước đầu.",
    keyLimits: [
      "Chống chỉ định tuyệt đối QUẢ KHẾ (nguy cơ ngộ độc thần kinh caramboxin)",
      "Tránh thịt chế biến sẵn, nội tạng, đồ hộp giàu phốt-pho vô cơ",
      "Rau củ giàu kali cần ngâm & luộc bỏ nước đầu để giảm 30–50% kali",
    ],
    citationIds: ["kdigo_2024", "nkf_starfruit", "who_sodium"],
  },
  {
    id: "gout",
    name: "Bệnh Gout (Axit uric cao)",
    shortName: "Gout",
    englishName: "Gout / Hyperuricemia",
    summary:
      "Chặn nội tạng động vật, hải sản có vỏ, cá giàu purin, nước hầm xương đậm đặc và rượu bia.",
    keyLimits: [
      "Tránh nội tạng (gan, lòng, tim, cật), tôm/cua/sò/ốc, cá trích/cá cơm/cá mòi",
      "Tránh nước dùng xương hầm đặc & rượu bia; giới hạn thịt đỏ",
    ],
    citationIds: ["acr_2020", "nin_vn"],
  },
  {
    id: "dyslipidemia",
    name: "Mỡ máu cao / Tim mạch",
    shortName: "Mỡ máu / Tim mạch",
    englishName: "Dyslipidemia & CVD",
    summary:
      "Chặn mỡ động vật, da gia cầm, thịt ba chỉ béo, nước cốt dừa đậm đặc, nội tạng và đồ chiên ngập dầu.",
    keyLimits: [
      "Chất béo bão hòa < 5–6% tổng năng lượng; loại bỏ chất béo chuyển hóa",
      "Ưu tiên thịt nạc bỏ da, cá giàu Omega-3, dầu thực vật lượng nhỏ",
    ],
    citationIds: ["aha_dash", "nin_vn"],
  },
  {
    id: "gastritis",
    name: "Viêm loét dạ dày - tá tràng",
    shortName: "Dạ dày",
    englishName: "Gastritis / Peptic Ulcer",
    summary:
      "Chặn ớt cay, sa tế, rượu bia, giấm chua gắt và cảnh báo gia vị chua/tiêu/chiên ngập dầu gây kích ứng niêm mạc.",
    keyLimits: [
      "Loại bỏ ớt tươi, sa tế, dưa cà muối chua, giấm gắt và đồ uống có cồn",
      "Giảm tiêu, chanh/me chua mạnh; ưu tiên hấp, luộc, kho nhạt dễ tiêu",
    ],
    citationIds: ["acg_gastritis"],
  },
  {
    id: "fatty_liver",
    name: "Gan nhiễm mỡ",
    shortName: "Gan nhiễm mỡ",
    englishName: "MASLD / Fatty Liver",
    summary:
      "Chặn rượu bia, đường tinh luyện/fructose, mỡ động vật bão hòa và đồ chiên rán ngập dầu.",
    keyLimits: [
      "Tránh cồn, đường tự do/siro fructose và mỡ động vật/da béo",
      "Giảm tinh bột tinh chế, tăng rau xanh & đạm nạc ít dầu",
    ],
    citationIds: ["easl_masld", "nin_vn"],
  },
];

export const CONDITIONS_MAP: Record<ConditionId, ConditionDefinition> =
  CONDITIONS_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<ConditionId, ConditionDefinition>
  );

export const COMMON_ALLERGIES = [
  "Đậu phộng (lạc)",
  "Tôm / Cua / Hải sản có vỏ",
  "Sữa bò / Lactose",
  "Trứng",
  "Đậu nành",
  "Lúa mì / Gluten",
  "Mè (vừng)",
  "Cá",
];
