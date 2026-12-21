import type {
  ConditionDefinition,
  ConditionId,
  MedicalCitation,
} from "./types";

export const MEDICAL_DISCLAIMER =
  "Kết quả tham khảo có thể thiếu hoặc sai. Hãy đối chiếu nhãn gốc và trao đổi với chuyên gia y tế. Không tự điều chỉnh thuốc dựa trên kết quả này.";

export const CITATIONS: Record<string, MedicalCitation> = {
  ada_2025: {
    id: "ada_2025",
    organization: "American Diabetes Association (ADA)",
    shortLabel: "ADA 2025",
    title: "Standards of Care in Diabetes—2025, mục 5: Medical Nutrition Therapy",
    year: "2025",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11635047/",
    keyThreshold: "ADA nhấn mạnh chất lượng dinh dưỡng, giảm thực phẩm giàu đường bổ sung và tinh bột tinh chế, cùng kế hoạch ăn uống phù hợp từng người.",
  },
  who_sodium: {
    id: "who_sodium",
    organization: "World Health Organization (WHO)",
    shortLabel: "WHO Sodium",
    title: "Sodium reduction",
    year: "2026",
    url: "https://www.who.int/news-room/fact-sheets/detail/sodium-reduction",
    keyThreshold: "WHO nêu mốc tham khảo cho người trưởng thành là dưới 2.000 mg natri/ngày, tương đương dưới 5 g muối/ngày.",
  },
  aha_dash: {
    id: "aha_dash",
    organization: "American Heart Association (AHA)",
    shortLabel: "AHA 2026",
    title: "2026 Dietary Guidance to Improve Cardiovascular Health — Top Things to Know",
    year: "2026",
    url: "https://professional.heart.org/en/science-news/2026-dietary-guidance-to-improve-cardiovascular-health/top-things-to-know/",
    keyThreshold: "AHA nhấn mạnh mô hình ăn uống tổng thể, giảm natri và thay nguồn chất béo bão hòa bằng nguồn chất béo không bão hòa.",
  },
  kdigo_2024: {
    id: "kdigo_2024",
    organization: "KDIGO (Kidney Disease: Improving Global Outcomes)",
    shortLabel: "KDIGO 2024",
    title: "2024 CKD Guideline — Executive Summary, mục 3.3 và 3.11",
    year: "2024",
    url: "https://kdigo.org/wp-content/uploads/2017/02/KDIGO-2024-CKD-Guideline-Executive-Summary.pdf",
    keyThreshold: "Hướng dẫn đề cập dinh dưỡng đa dạng và điều chỉnh natri, đạm, kali, phốt-pho theo giai đoạn bệnh, xét nghiệm và tình trạng dinh dưỡng.",
  },
  nkf_starfruit: {
    id: "nkf_starfruit",
    organization: "National Kidney Foundation (NKF)",
    shortLabel: "NKF · Quả khế",
    title: "Why You Should Avoid Eating Starfruit",
    year: "truy cập 20/12/2026",
    url: "https://www.kidney.org/kidney-topics/why-you-should-avoid-eating-starfruit",
    keyThreshold: "NKF cảnh báo độc tố thần kinh trong quả khế có thể tích tụ và gây biến chứng nghiêm trọng ở người mắc bệnh thận.",
  },
  acr_2020: {
    id: "acr_2020",
    organization: "American College of Rheumatology (ACR)",
    shortLabel: "ACR Gout",
    title: "2020 American College of Rheumatology Guideline for the Management of Gout, bảng 7",
    year: "2020",
    url: "https://rheumatology.org/api/asset/blt04d52e3b6ff5112f",
    keyThreshold: "ACR đưa ra khuyến nghị có điều kiện về hạn chế purin, rượu bia và siro giàu fructose; bằng chứng về tác động của chế độ ăn có giới hạn.",
  },
  acg_gastritis: {
    id: "acg_gastritis",
    organization: "National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK)",
    shortLabel: "NIDDK · Loét dạ dày",
    title: "Eating, Diet, & Nutrition for Peptic Ulcers",
    year: "2022",
    url: "https://www.niddk.nih.gov/health-information/digestive-diseases/peptic-ulcers-stomach-ulcers/eating-diet-nutrition",
    keyThreshold: "NIDDK cho biết bằng chứng hiện có chưa xác lập chế độ ăn đặc biệt hoặc loại trừ thực phẩm cụ thể để phòng hoặc điều trị loét dạ dày tá tràng. Quy tắc ứng dụng chỉ minh họa đối chiếu thành phần.",
  },
  easl_masld: {
    id: "easl_masld",
    organization: "EASL / EASD / EASO",
    shortLabel: "EASL MASLD 2024",
    title: "Clinical Practice Guidelines on the Management of Metabolic Dysfunction-Associated Steatotic Liver Disease (MASLD)",
    year: "2024",
    url: "https://easlcampus.eu/sites/default/files/2024-08/EASL_CPGs_management_of_MASLD.pdf",
    keyThreshold: "Hướng dẫn đề cập cải thiện chất lượng chế độ ăn, giảm thực phẩm chế biến nhiều đường và chất béo bão hòa, đồ uống có đường và đánh giá lượng cồn.",
  },
  nin_vn: {
    id: "nin_vn",
    organization: "Viện Dinh dưỡng Quốc gia — Bộ Y tế Việt Nam",
    shortLabel: "Viện Dinh dưỡng VN",
    title: "Mười lời khuyên dinh dưỡng hợp lý đến năm 2030 (Quyết định 3594/QĐ-BYT)",
    year: "2024",
    url: "https://viendinhduong.vn/vi/professional-activities/nhung-loi-khuyen-dinh-duong-hop-ly/muoi-loi-khuyen-dinh-duong-hop-ly-den-nam-2030-67e955ffd306f8227c02d2c4",
    keyThreshold: "Khuyến nghị dinh dưỡng cộng đồng đề cập ăn đa dạng, cân đối và giảm thực phẩm nhiều muối, đường, dầu mỡ cùng đồ uống có cồn.",
  },
  allergy_standard: {
    id: "allergy_standard",
    organization: "U.S. Food and Drug Administration (FDA)",
    shortLabel: "FDA · Dị ứng thực phẩm",
    title: "Food Allergies",
    year: "truy cập 20/12/2026",
    url: "https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies",
    keyThreshold: "FDA mô tả dị nguyên thực phẩm, ghi nhãn và nguy cơ nhiễm chéo. Đối chiếu tự động có thể bỏ sót dị nguyên, kể cả khi danh sách thành phần không khớp.",
  },
  fda_grapefruit: {
    id: "fda_grapefruit",
    organization: "U.S. Food and Drug Administration (FDA)",
    shortLabel: "FDA Drug–Food",
    title: "Grapefruit Juice and Some Drugs Don't Mix",
    year: "truy cập 20/12/2026",
    url: "https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix",
    keyThreshold: "Bưởi chùm có thể tương tác với một số thuốc statin và thuốc huyết áp, với mức độ phụ thuộc hoạt chất, lượng tiêu thụ và từng người.",
  },
  fda_metformin: {
    id: "fda_metformin",
    organization: "DailyMed (U.S. National Library of Medicine) — nhãn thuốc",
    shortLabel: "Metformin · DailyMed",
    title: "Metformin hydrochloride tablets — Warnings and Precautions, mục 5.1",
    year: "2026",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f4fc759a-057e-4b5d-b8ab-13bc5eeb24e4",
    keyThreshold: "Nhãn thuốc liệt kê uống quá nhiều cồn là yếu tố nguy cơ nhiễm toan lactic khi dùng metformin.",
  },
  aha_warfarin: {
    id: "aha_warfarin",
    organization: "American Heart Association (AHA)",
    shortLabel: "AHA Warfarin",
    title: "A Guide to Taking Warfarin",
    year: "2024",
    url: "https://www.heart.org/en/health-topics/arrhythmia/prevention--treatment-of-arrhythmia/a-patients-guide-to-taking-warfarin",
    keyThreshold: "AHA giải thích rằng thay đổi lượng vitamin K trong chế độ ăn có thể ảnh hưởng INR và nhấn mạnh tính ổn định của lượng vitamin K tiêu thụ.",
  },
  kdigo_acei_k: {
    id: "kdigo_acei_k",
    organization: "KDIGO (Kidney Disease: Improving Global Outcomes)",
    shortLabel: "KDIGO · Kali",
    title: "2024 CKD Guideline — Executive Summary, mục 3.6 và 3.11",
    year: "2024",
    url: "https://kdigo.org/wp-content/uploads/2017/02/KDIGO-2024-CKD-Guideline-Executive-Summary.pdf",
    keyThreshold: "KDIGO nêu nguy cơ tăng kali máu khi dùng ACEi/ARB và vai trò của xét nghiệm cùng đánh giá cá nhân hóa trong quản lý kali.",
  },
};

export const CONDITIONS_LIST: ConditionDefinition[] = [
  {
    id: "diabetes",
    name: "Đái tháo đường",
    shortName: "Tiểu đường",
    englishName: "Diabetes Mellitus",
    summary:
      "Đối chiếu đường bổ sung và nguồn tinh bột tinh chế trong thành phần.",
    keyLimits: [
      "Đường bổ sung và đồ uống có đường",
      "Chất lượng và lượng carbohydrate trong khẩu phần",
    ],
    citationIds: ["ada_2025", "nin_vn"],
  },
  {
    id: "hypertension",
    name: "Cao huyết áp",
    shortName: "Cao huyết áp",
    englishName: "Hypertension",
    summary:
      "Đối chiếu nguồn natri từ gia vị mặn và thực phẩm chế biến.",
    keyLimits: [
      "Natri từ thực phẩm và gia vị",
      "Mức tham khảo chung trong hướng dẫn dinh dưỡng",
    ],
    citationIds: ["who_sodium", "aha_dash", "nin_vn"],
  },
  {
    id: "ckd",
    name: "Suy thận mạn",
    shortName: "Suy thận mạn",
    englishName: "Chronic Kidney Disease (CKD)",
    summary:
      "Đối chiếu quả khế, thực phẩm giàu natri, kali và phốt-pho. Mức phù hợp phụ thuộc giai đoạn bệnh và xét nghiệm.",
    keyLimits: [
      "Nguy cơ độc tố trong quả khế",
      "Natri, kali và phốt-pho trong thành phần",
      "Nhu cầu dinh dưỡng tùy tình trạng bệnh",
    ],
    citationIds: ["kdigo_2024", "nkf_starfruit", "who_sodium"],
  },
  {
    id: "gout",
    name: "Bệnh Gout (Axit uric cao)",
    shortName: "Gout",
    englishName: "Gout / Hyperuricemia",
    summary:
      "Đối chiếu nguồn purin và đồ uống có cồn theo danh sách minh họa.",
    keyLimits: [
      "Thực phẩm giàu purin",
      "Đồ uống có cồn và đường bổ sung",
    ],
    citationIds: ["acr_2020", "nin_vn"],
  },
  {
    id: "dyslipidemia",
    name: "Mỡ máu cao / Tim mạch",
    shortName: "Mỡ máu / Tim mạch",
    englishName: "Dyslipidemia & CVD",
    summary:
      "Đối chiếu nguồn chất béo bão hòa và thực phẩm chiên rán trong thành phần.",
    keyLimits: [
      "Nguồn chất béo bão hòa",
      "Chất lượng chế độ ăn tổng thể",
    ],
    citationIds: ["aha_dash", "nin_vn"],
  },
  {
    id: "gastritis",
    name: "Viêm loét dạ dày - tá tràng",
    shortName: "Dạ dày",
    englishName: "Gastritis / Peptic Ulcer",
    summary:
      "Minh họa đối chiếu thực phẩm có thể liên quan triệu chứng ở từng người. Các cảnh báo chưa được xác lập cho bệnh loét dạ dày.",
    keyLimits: [
      "Thành phần có thể liên quan triệu chứng",
      "Mức dung nạp tùy từng người",
    ],
    citationIds: ["acg_gastritis"],
  },
  {
    id: "fatty_liver",
    name: "Gan nhiễm mỡ",
    shortName: "Gan nhiễm mỡ",
    englishName: "MASLD / Fatty Liver",
    summary:
      "Đối chiếu đồ uống có cồn, đường bổ sung và nguồn chất béo bão hòa.",
    keyLimits: [
      "Đường bổ sung, đồ uống có cồn",
      "Chất lượng chế độ ăn tổng thể",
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
