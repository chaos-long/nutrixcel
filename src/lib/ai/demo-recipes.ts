import { withBasePath } from "@/lib/base-path";
import { formatScaledQuantity, normalizeVietnamese } from "@/lib/utils";
import type { RawDishDecomposition } from "@/lib/medical/types";

interface DemoRecipeEntry {
  aliases: string[];
  tag: string;
  recipe: RawDishDecomposition;
}

export interface FeaturedDishMeta {
  name: string;
  hint: string;
  imageUrl: string;
  totalMinutes: number;
  categoryLabel: string;
}

export const FEATURED_DEMO_DISHES: FeaturedDishMeta[] = [
  {
    name: "Thịt kho tàu",
    hint: "Đường, thịt ba chỉ, nước dừa",
    imageUrl: withBasePath("/images/dishes/thit-kho-tau.jpg"),
    totalMinutes: 65,
    categoryLabel: "Món kho",
  },
  {
    name: "Canh chua cá lóc",
    hint: "Có khế chua — thử với Suy thận",
    imageUrl: withBasePath("/images/dishes/canh-chua-ca-loc.jpg"),
    totalMinutes: 35,
    categoryLabel: "Món canh",
  },
  {
    name: "Gỏi bưởi tôm thịt",
    hint: "Thử tương tác thuốc Statin + Bưởi",
    imageUrl: withBasePath("/images/dishes/goi-buoi-tom-thit.jpg"),
    totalMinutes: 30,
    categoryLabel: "Món gỏi",
  },
  {
    name: "Bún bò Huế",
    hint: "Mắm ruốc, sa tế, nước hầm xương",
    imageUrl: withBasePath("/images/dishes/bun-bo-hue.jpg"),
    totalMinutes: 115,
    categoryLabel: "Món nước",
  },
  {
    name: "Phở bò tái nạm",
    hint: "Xương bò, bánh phở, nạm bò",
    imageUrl: withBasePath("/images/dishes/pho-bo.jpg"),
    totalMinutes: 140,
    categoryLabel: "Món nước",
  },
  {
    name: "Cá kho tộ",
    hint: "Tóp mỡ, nước màu đường, nước mắm",
    imageUrl: withBasePath("/images/dishes/ca-kho-to.jpg"),
    totalMinutes: 45,
    categoryLabel: "Món kho",
  },
  {
    name: "Gà chiên nước mắm",
    hint: "Chiên ngập dầu, da gà, đường",
    imageUrl: withBasePath("/images/dishes/ga-chien-nuoc-mam.jpg"),
    totalMinutes: 40,
    categoryLabel: "Món chiên",
  },
  {
    name: "Ức gà áp chảo bông cải xanh",
    hint: "Món chuẩn lành mạnh đối chiếu",
    imageUrl: withBasePath("/images/dishes/uc-ga-ap-chao.jpg"),
    totalMinutes: 30,
    categoryLabel: "Ăn lành mạnh",
  },
];

export function getDishImageUrl(dishName: string): string | null {
  const norm = normalizeVietnamese(dishName);
  for (const dish of FEATURED_DEMO_DISHES) {
    const normDish = normalizeVietnamese(dish.name);
    if (norm.includes(normDish) || normDish.includes(norm)) {
      return dish.imageUrl;
    }
  }
  if (norm.includes("pho bo")) return withBasePath("/images/dishes/pho-bo.jpg");
  if (norm.includes("bun bo")) return withBasePath("/images/dishes/bun-bo-hue.jpg");
  if (norm.includes("canh chua")) return withBasePath("/images/dishes/canh-chua-ca-loc.jpg");
  if (norm.includes("thit kho")) return withBasePath("/images/dishes/thit-kho-tau.jpg");
  if (norm.includes("ca kho")) return withBasePath("/images/dishes/ca-kho-to.jpg");
  if (norm.includes("goi buoi")) return withBasePath("/images/dishes/goi-buoi-tom-thit.jpg");
  if (norm.includes("ga chien")) return withBasePath("/images/dishes/ga-chien-nuoc-mam.jpg");
  if (norm.includes("uc ga")) return withBasePath("/images/dishes/uc-ga-ap-chao.jpg");
  return null;
}

const DEMO_RECIPES: DemoRecipeEntry[] = [
  {
    aliases: ["thit kho tau", "thit kho trung", "thit kho hot vit", "thit kho nuoc dua"],
    tag: "Món mặn truyền thống",
    recipe: {
      dishName: "Thịt kho tàu (Thịt kho trứng nước dừa)",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 50,
      summary:
        "Món kho truyền thống đậm đà với thịt ba chỉ mềm rục, trứng vịt bùi và nước dừa tươi kho sánh màu cánh gián.",
      ingredients: [
        {
          id: "tkt-1",
          name: "Thịt ba chỉ heo",
          amount: 400,
          unit: "g",
          displayQuantity: "400g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt ba chỉ heo tươi",
          riskTags: ["high_saturated_fat", "red_meat"],
          aiSuggestedSubstitute: {
            name: "Thịt nạc thăn heo hoặc thịt nạc vai lọc mỡ",
            purchaseQuery: "thịt nạc thăn heo tươi",
            ratioHint: "Thay thế 1:1 (400g)",
            cookingTip:
              "Ướp thêm 1 thìa cà phê dầu ô-liu và kho lửa nhỏ vừa đủ chín mềm để thịt nạc không bị khô.",
          },
        },
        {
          id: "tkt-2",
          name: "Trứng vịt",
          amount: 4,
          unit: "quả",
          displayQuantity: "4 quả",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "trứng vịt tươi",
          riskTags: ["high_cholesterol"],
          aiSuggestedSubstitute: {
            name: "Đậu phụ chiên nồi không dầu (hoặc chỉ ăn lòng trắng trứng)",
            purchaseQuery: "đậu hũ trắng tươi",
            ratioHint: "Thay 2 quả trứng bằng 150g đậu hũ",
            cookingTip: "Cắt đậu hũ miếng vuông, áp chảo vàng mặt rồi thả vào kho chung 10 phút cuối.",
          },
        },
        {
          id: "tkt-3",
          name: "Nước dừa tươi",
          amount: 300,
          unit: "ml",
          displayQuantity: "300ml",
          category: "other",
          role: "Nước kho tạo ngọt",
          purchaseQuery: "dừa tươi xiêm",
          riskTags: ["high_potassium"],
          aiSuggestedSubstitute: {
            name: "Nước lọc nấu cùng vài lát củ cải trắng",
            purchaseQuery: "củ cải trắng tươi",
            ratioHint: "300ml nước lọc + 100g củ cải trắng",
            cookingTip: "Củ cải trắng giúp nước kho ngọt thanh tự nhiên, ít kali và ít đường hơn nước dừa.",
          },
        },
        {
          id: "tkt-4",
          name: "Đường cát trắng (thắng nước màu & nêm)",
          amount: 25,
          unit: "g",
          displayQuantity: "25g (~2 thìa canh)",
          category: "seasoning",
          role: "Gia vị tạo ngọt & màu",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "tkt-5",
          name: "Nước mắm nguyên chất",
          amount: 30,
          unit: "ml",
          displayQuantity: "2 thìa canh (30ml)",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "tkt-6",
          name: "Hành tím tươi",
          amount: 30,
          unit: "g",
          displayQuantity: "3 củ (30g)",
          category: "vegetable",
          role: "Gia vị tạo thơm",
          purchaseQuery: "hành tím tươi",
          riskTags: [],
        },
        {
          id: "tkt-7",
          name: "Tỏi tươi",
          amount: 15,
          unit: "g",
          displayQuantity: "3 tép (15g)",
          category: "vegetable",
          role: "Gia vị tạo thơm",
          purchaseQuery: "tỏi tươi",
          riskTags: [],
        },
        {
          id: "tkt-8",
          name: "Ớt tươi",
          amount: 1,
          unit: "quả",
          displayQuantity: "1 quả",
          category: "vegetable",
          role: "Tạo vị cay",
          purchaseQuery: "ớt sừng tươi",
          riskTags: ["spicy_irritant"],
          isOptional: true,
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế thịt và luộc trứng",
          instruction:
            "Rửa sạch thịt ba chỉ, cắt miếng vuông 3–4cm, chần sơ nước sôi 2 phút để khử mùi rồi vớt ráo. Luộc chín trứng vịt, ngâm nước lạnh và bóc vỏ.",
          relatedIngredientIds: ["tkt-1", "tkt-2"],
        },
        {
          stepNumber: 2,
          title: "Ướp thịt thấm vị",
          instruction:
            "Băm nhỏ hành tím và tỏi. Ướp thịt với hành tỏi băm, nước mắm và đường cát trong 20 phút cho thấm đều.",
          relatedIngredientIds: ["tkt-1", "tkt-4", "tkt-5", "tkt-6", "tkt-7"],
        },
        {
          stepNumber: 3,
          title: "Thắng nước màu và đảo săn thịt",
          instruction:
            "Đun chảy một phần đường cát đến khi chuyển màu cánh gián, cho thịt đã ướp vào đảo săn các mặt khoảng 5 phút.",
          relatedIngredientIds: ["tkt-1", "tkt-4"],
        },
        {
          stepNumber: 4,
          title: "Kho mềm với nước dừa và trứng",
          instruction:
            "Đổ nước dừa tươi ngập mặt thịt, đun sôi hớt bọt rồi hạ lửa nhỏ kho 35–40 phút. Cho trứng vịt và ớt tươi vào kho thêm 10 phút cho thấm màu rồi tắt bếp.",
          relatedIngredientIds: ["tkt-2", "tkt-3", "tkt-8"],
        },
      ],
    },
  },
  {
    aliases: ["canh chua ca loc", "canh chua ca", "canh chua nam bo", "canh chua khe"],
    tag: "Canh truyền thống Nam Bộ",
    recipe: {
      dishName: "Canh chua cá lóc nấu khế & cà chua",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      summary:
        "Món canh chua thanh mát đặc trưng miền Nam với cá lóc đồng, khế chua, cà chua, đậu bắp, giá đỗ và rau thơm ngò gai.",
      ingredients: [
        {
          id: "cc-1",
          name: "Cá lóc tươi làm sạch",
          amount: 350,
          unit: "g",
          displayQuantity: "350g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "cá lóc làm sạch tươi",
          riskTags: [],
        },
        {
          id: "cc-2",
          name: "Khế chua",
          amount: 100,
          unit: "g",
          displayQuantity: "2 quả (100g)",
          category: "fruit",
          role: "Tạo vị chua",
          purchaseQuery: "khế chua tươi",
          riskTags: ["starfruit_toxin", "acidic_irritant"],
        },
        {
          id: "cc-3",
          name: "Cà chua chín",
          amount: 150,
          unit: "g",
          displayQuantity: "2 quả (150g)",
          category: "vegetable",
          role: "Rau củ nấu canh",
          purchaseQuery: "cà chua tươi",
          riskTags: ["high_potassium", "acidic_irritant"],
        },
        {
          id: "cc-4",
          name: "Đậu bắp tươi",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "vegetable",
          role: "Rau củ nấu canh",
          purchaseQuery: "đậu bắp tươi",
          riskTags: [],
        },
        {
          id: "cc-5",
          name: "Giá đỗ tươi",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "vegetable",
          role: "Rau ăn kèm",
          purchaseQuery: "giá đỗ sạch",
          riskTags: [],
        },
        {
          id: "cc-6",
          name: "Me chua chín",
          amount: 25,
          unit: "g",
          displayQuantity: "25g",
          category: "seasoning",
          role: "Tạo vị chua",
          purchaseQuery: "me chua nấu canh",
          riskTags: ["acidic_irritant"],
        },
        {
          id: "cc-7",
          name: "Đường cát trắng",
          amount: 15,
          unit: "g",
          displayQuantity: "1 thìa canh (15g)",
          category: "seasoning",
          role: "Cân bằng vị chua ngọt",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "cc-8",
          name: "Nước mắm",
          amount: 20,
          unit: "ml",
          displayQuantity: "1.5 thìa canh (20ml)",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "cc-9",
          name: "Rau ngổ & ngò gai",
          amount: 30,
          unit: "g",
          displayQuantity: "1 bó nhỏ (30g)",
          category: "vegetable",
          role: "Rau thơm",
          purchaseQuery: "ngò gai rau om",
          riskTags: [],
        },
        {
          id: "cc-10",
          name: "Ớt tươi",
          amount: 1,
          unit: "quả",
          displayQuantity: "1 quả cắt lát",
          category: "vegetable",
          role: "Tạo vị cay",
          purchaseQuery: "ớt tươi",
          riskTags: ["spicy_irritant"],
          isOptional: true,
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế cá lóc và rau củ",
          instruction:
            "Rửa sạch cá lóc, cắt khúc vừa ăn. Cắt múi cau cà chua, cắt lát hình sao khế chua, cắt xéo đậu bắp và rửa sạch giá đỗ, rau ngổ, ngò gai.",
          relatedIngredientIds: ["cc-1", "cc-2", "cc-3", "cc-4", "cc-5", "cc-9"],
        },
        {
          stepNumber: 2,
          title: "Nấu nước canh chua",
          instruction:
            "Dầm me chua với nước nóng lọc lấy nước cốt. Đun sôi 1 lít nước, cho nước cốt me, cà chua và khế chua vào nấu 5 phút.",
          relatedIngredientIds: ["cc-2", "cc-3", "cc-6"],
        },
        {
          stepNumber: 3,
          title: "Thả cá và nêm gia vị",
          instruction:
            "Cho cá lóc vào nấu sôi nhẹ 8–10 phút đến khi cá chín tới, không khuấy mạnh tránh nát cá. Nêm nước mắm và đường cát vừa miệng.",
          relatedIngredientIds: ["cc-1", "cc-7", "cc-8"],
        },
        {
          stepNumber: 4,
          title: "Cho rau nhanh chín và hoàn thiện",
          instruction:
            "Thêm đậu bắp nấu 2 phút, thả giá đỗ, rau ngổ, ngò gai cắt nhỏ và ớt tươi cắt lát rồi tắt bếp ngay để rau giữ độ giòn.",
          relatedIngredientIds: ["cc-4", "cc-5", "cc-9", "cc-10"],
        },
      ],
    },
  },
  {
    aliases: ["goi buoi tom thit", "goi buoi", "nom buoi tom thit"],
    tag: "Món gỏi khai vị",
    recipe: {
      dishName: "Gỏi bưởi tôm thịt",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 10,
      summary:
        "Món gỏi thanh mát từ tép bưởi da xanh, tôm sú luộc, thịt ba chỉ, rau răm, đậu phộng rang và nước mắm chua ngọt.",
      ingredients: [
        {
          id: "gb-1",
          name: "Bưởi da xanh (tách tép)",
          amount: 250,
          unit: "g",
          displayQuantity: "1/2 quả (250g tép)",
          category: "fruit",
          role: "Nguyên liệu chính",
          purchaseQuery: "bưởi da xanh",
          riskTags: ["grapefruit_cyp3a4"],
        },
        {
          id: "gb-2",
          name: "Tôm sú tươi",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "tôm sú tươi",
          riskTags: ["shellfish_seafood", "high_purine", "high_cholesterol"],
        },
        {
          id: "gb-3",
          name: "Thịt ba chỉ luộc",
          amount: 120,
          unit: "g",
          displayQuantity: "120g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt ba chỉ heo tươi",
          riskTags: ["high_saturated_fat", "red_meat"],
          aiSuggestedSubstitute: {
            name: "Ức gà luộc xé sợi bỏ da",
            purchaseQuery: "ức gà phi lê không da",
            ratioHint: "Thay 120g ba chỉ bằng 120g ức gà luộc",
            cookingTip: "Luộc ức gà với gừng tươi cho thơm rồi xé sợi trộn gỏi.",
          },
        },
        {
          id: "gb-4",
          name: "Đường cát trắng (pha nước trộn gỏi)",
          amount: 20,
          unit: "g",
          displayQuantity: "1.5 thìa canh (20g)",
          category: "seasoning",
          role: "Nước sốt trộn gỏi",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "gb-5",
          name: "Nước mắm",
          amount: 20,
          unit: "ml",
          displayQuantity: "1.5 thìa canh (20ml)",
          category: "seasoning",
          role: "Nước sốt trộn gỏi",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "gb-6",
          name: "Ớt tươi & tỏi băm",
          amount: 10,
          unit: "g",
          displayQuantity: "1 quả ớt + 2 tép tỏi",
          category: "vegetable",
          role: "Tạo vị cay thơm",
          purchaseQuery: "ớt tươi tỏi tươi",
          riskTags: ["spicy_irritant"],
          isOptional: true,
        },
        {
          id: "gb-7",
          name: "Đậu phộng rang giã dập",
          amount: 25,
          unit: "g",
          displayQuantity: "25g",
          category: "other",
          role: "Topping bùi giòn",
          purchaseQuery: "đậu phộng rang",
          riskTags: [],
          isOptional: true,
        },
        {
          id: "gb-8",
          name: "Cà rốt, rau răm & hành phi",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "vegetable",
          role: "Rau thơm trộn gỏi",
          purchaseQuery: "cà rốt rau răm tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế bưởi, cà rốt và rau răm",
          instruction:
            "Tách múi bưởi da xanh giữ nguyên tép ráo nước. Bào sợi cà rốt, nhặt rửa sạch rau răm thái rối.",
          relatedIngredientIds: ["gb-1", "gb-8"],
        },
        {
          stepNumber: 2,
          title: "Luộc tôm và thịt",
          instruction:
            "Luộc chín thịt ba chỉ thái lát mỏng. Hấp hoặc luộc chín tôm sú, bóc vỏ, chẻ đôi dọc lưng.",
          relatedIngredientIds: ["gb-2", "gb-3"],
        },
        {
          stepNumber: 3,
          title: "Pha nước mắm trộn gỏi",
          instruction:
            "Khuấy tan đường cát, nước mắm, nước cốt chanh cùng tỏi và ớt băm nhuyễn.",
          relatedIngredientIds: ["gb-4", "gb-5", "gb-6"],
        },
        {
          stepNumber: 4,
          title: "Trộn gỏi và rắc đậu phộng",
          instruction:
            "Trộn nhẹ tay tép bưởi, tôm, thịt, cà rốt và rau răm với nước trộn gỏi ngay trước khi ăn, rắc đậu phộng rang lên mặt.",
          relatedIngredientIds: ["gb-1", "gb-2", "gb-3", "gb-7", "gb-8"],
        },
      ],
    },
  },
  {
    aliases: ["bun bo hue", "bun bo"],
    tag: "Món nước đặc sản",
    recipe: {
      dishName: "Bún bò Huế",
      servings: 2,
      prepTimeMinutes: 25,
      cookTimeMinutes: 90,
      summary:
        "Đặc sản cố đô với nước dùng xương hầm thơm mùi sả và mắm ruốc Huế, ăn kèm bắp bò, giò heo, chả lụa, bún sợi to và sa tế cay.",
      ingredients: [
        {
          id: "bbh-1",
          name: "Xương ống bò hầm nước dùng",
          amount: 400,
          unit: "g",
          displayQuantity: "400g",
          category: "protein",
          role: "Nước dùng",
          purchaseQuery: "xương ống bò tươi",
          riskTags: ["bone_broth", "high_purine", "red_meat"],
        },
        {
          id: "bbh-2",
          name: "Thịt bắp bò",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt bắp bò tươi",
          riskTags: ["red_meat"],
        },
        {
          id: "bbh-3",
          name: "Giò heo (chân giò)",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "chân giò heo tươi",
          riskTags: ["high_saturated_fat", "red_meat"],
        },
        {
          id: "bbh-4",
          name: "Chả lụa (giò lụa)",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "protein",
          role: "Topping",
          purchaseQuery: "chả lụa",
          riskTags: ["processed_meat", "high_sodium", "high_phosphorus"],
        },
        {
          id: "bbh-5",
          name: "Mắm ruốc Huế",
          amount: 20,
          unit: "g",
          displayQuantity: "1.5 thìa canh (20g)",
          category: "seasoning",
          role: "Gia vị tạo hương đặc trưng",
          purchaseQuery: "mắm ruốc Huế",
          riskTags: ["fermented_salty", "high_sodium", "shellfish_seafood", "high_purine"],
        },
        {
          id: "bbh-6",
          name: "Sa tế ớt cay",
          amount: 15,
          unit: "g",
          displayQuantity: "1 thìa canh (15g)",
          category: "seasoning",
          role: "Tạo cay & màu",
          purchaseQuery: "sa tế tôm ớt",
          riskTags: ["spicy_irritant", "high_sodium"],
        },
        {
          id: "bbh-7",
          name: "Bún tươi sợi to",
          amount: 350,
          unit: "g",
          displayQuantity: "350g",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bún tươi sợi to",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "bbh-8",
          name: "Sả cây tươi",
          amount: 60,
          unit: "g",
          displayQuantity: "4 cây (60g)",
          category: "vegetable",
          role: "Tạo mùi thơm",
          purchaseQuery: "sả cây tươi",
          riskTags: [],
        },
        {
          id: "bbh-9",
          name: "Hành tây & rau sống ăn kèm (bắp chuối, giá, rau thơm)",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          category: "vegetable",
          role: "Rau ăn kèm",
          purchaseQuery: "rau sống ăn bún bò",
          riskTags: [],
        },
        {
          id: "bbh-10",
          name: "Đường phèn",
          amount: 15,
          unit: "g",
          displayQuantity: "15g",
          category: "seasoning",
          role: "Tạo ngọt thanh",
          purchaseQuery: "đường phèn",
          riskTags: ["high_sugar"],
        },
        {
          id: "bbh-11",
          name: "Muối & hạt nêm",
          amount: 10,
          unit: "g",
          displayQuantity: "2 thìa cà phê",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "hạt nêm",
          riskTags: ["high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Chần xương và hầm nước dùng sả",
          instruction:
            "Chần xương ống bò, bắp bò và giò heo qua nước sôi 3 phút rồi rửa sạch. Hầm cùng 1.8 lít nước, sả cây đập dập và hành tây khoảng 60 phút.",
          relatedIngredientIds: ["bbh-1", "bbh-2", "bbh-3", "bbh-8", "bbh-9"],
        },
        {
          stepNumber: 2,
          title: "Pha mắm ruốc Huế và nêm nước dùng",
          instruction:
            "Hòa tan mắm ruốc Huế với nước ấm, để lắng cặn rồi gạn lấy phần nước trong đổ vào nồi nước dùng. Nêm đường phèn, muối, hạt nêm và sa tế ớt.",
          relatedIngredientIds: ["bbh-5", "bbh-6", "bbh-10", "bbh-11"],
        },
        {
          stepNumber: 3,
          title: "Thái thịt và trụng bún",
          instruction:
            "Vớt bắp bò chín thái lát mỏng, cắt lát chả lụa. Trụng bún tươi qua nước sôi cho nóng rồi xếp vào tô.",
          relatedIngredientIds: ["bbh-2", "bbh-4", "bbh-7"],
        },
        {
          stepNumber: 4,
          title: "Chan nước dùng và thưởng thức",
          instruction:
            "Xếp bắp bò, giò heo, chả lụa lên tô bún, chan nước dùng nóng và ăn kèm hành tây thái mỏng, rau sống tươi.",
          relatedIngredientIds: ["bbh-2", "bbh-3", "bbh-4", "bbh-9"],
        },
      ],
    },
  },
  {
    aliases: ["pho bo", "pho bo tai nam", "pho tai nam", "pho tai"],
    tag: "Món nước quốc dân",
    recipe: {
      dishName: "Phở bò tái nạm",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 120,
      summary:
        "Phở bò thơm hương quế hồi thảo quả nướng, nước hầm xương bò thanh ngọt với bánh phở tươi, thịt thăn bò tái và nạm bò mềm.",
      ingredients: [
        {
          id: "pb-1",
          name: "Xương ống bò",
          amount: 500,
          unit: "g",
          displayQuantity: "500g",
          category: "protein",
          role: "Nước dùng",
          purchaseQuery: "xương ống bò tươi",
          riskTags: ["bone_broth", "high_purine", "red_meat"],
        },
        {
          id: "pb-2",
          name: "Thịt thăn bò tái",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt thăn bò tươi",
          riskTags: ["red_meat"],
        },
        {
          id: "pb-3",
          name: "Thịt nạm bò (có gân mỡ)",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt nạm bò tươi",
          riskTags: ["red_meat", "high_saturated_fat"],
        },
        {
          id: "pb-4",
          name: "Bánh phở tươi",
          amount: 350,
          unit: "g",
          displayQuantity: "350g",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bánh phở tươi",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "pb-5",
          name: "Gói gia vị phở (quế, hồi, thảo quả) & gừng, hành tây",
          amount: 100,
          unit: "g",
          displayQuantity: "1 gói + 1 củ gừng + 1 hành tây",
          category: "vegetable",
          role: "Tạo hương thơm",
          purchaseQuery: "gia vị nấu phở bò gừng hành tây",
          riskTags: [],
        },
        {
          id: "pb-6",
          name: "Đường phèn",
          amount: 15,
          unit: "g",
          displayQuantity: "15g",
          category: "seasoning",
          role: "Làm dịu nước dùng",
          purchaseQuery: "đường phèn",
          riskTags: ["high_sugar"],
        },
        {
          id: "pb-7",
          name: "Nước mắm & muối",
          amount: 25,
          unit: "ml",
          displayQuantity: "1.5 thìa canh nước mắm + 1 thìa cà phê muối",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "pb-8",
          name: "Hành lá, ngò rí, giá đỗ & chanh tươi",
          amount: 120,
          unit: "g",
          displayQuantity: "120g",
          category: "vegetable",
          role: "Rau thơm ăn kèm",
          purchaseQuery: "hành lá ngò rí giá đỗ chanh",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nướng thơm gừng, hành tây và thảo mộc",
          instruction:
            "Nướng cháy xém nhẹ hành tây và gừng đập dập; rang thơm quế, hoa hồi, thảo quả trên chảo khô rồi cho vào túi lọc.",
          relatedIngredientIds: ["pb-5"],
        },
        {
          stepNumber: 2,
          title: "Chần xương và ninh nước dùng trong",
          instruction:
            "Chần xương ống bò và nạm bò 5 phút rồi rửa sạch. Cho vào nồi 2 lít nước cùng hành gừng nướng và túi gia vị phở, ninh nhỏ lửa 90 phút, thường xuyên hớt bọt.",
          relatedIngredientIds: ["pb-1", "pb-3", "pb-5"],
        },
        {
          stepNumber: 3,
          title: "Nêm gia vị và thái thịt bò",
          instruction:
            "Vớt nạm bò thái lát mỏng. Nêm nước dùng với đường phèn, muối và nước mắm. Thịt thăn bò thái thật mỏng để chần tái.",
          relatedIngredientIds: ["pb-2", "pb-3", "pb-6", "pb-7"],
        },
        {
          stepNumber: 4,
          title: "Trụng bánh phở và chan nước dùng sôi",
          instruction:
            "Trụng bánh phở vào tô, xếp thịt bò tái và nạm lên trên, rắc hành lá, ngò rí rồi chan ngập nước dùng đang sôi già. Ăn nóng kèm giá đỗ và chanh.",
          relatedIngredientIds: ["pb-2", "pb-4", "pb-8"],
        },
      ],
    },
  },
  {
    aliases: ["ga chien nuoc mam", "canh ga chien nuoc mam", "dui ga chien nuoc mam"],
    tag: "Món chiên đậm đà",
    recipe: {
      dishName: "Gà chiên nước mắm tỏi ớt",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 25,
      summary:
        "Cánh/đùi gà chiên vàng giòn rụm áo lớp sốt nước mắm đường tỏi ớt bóng đẹp, thơm nức mũi.",
      ingredients: [
        {
          id: "gcnm-1",
          name: "Cánh gà / Đùi gà có da",
          amount: 450,
          unit: "g",
          displayQuantity: "450g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "cánh gà tươi",
          riskTags: ["high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Ức gà hoặc má đùi gà lọc bỏ hoàn toàn da",
            purchaseQuery: "ức gà phi lê không da",
            ratioHint: "Thay thế 1:1 (450g)",
            cookingTip:
              "Cắt miếng vừa ăn và nướng bằng nồi chiên không dầu ở 180°C trong 15 phút để thơm ngon không ngấm mỡ.",
          },
        },
        {
          id: "gcnm-2",
          name: "Dầu ăn (chiên ngập dầu)",
          amount: 150,
          unit: "ml",
          displayQuantity: "150ml",
          category: "oil_fat",
          role: "Chiên giòn",
          purchaseQuery: "dầu ăn thực vật",
          riskTags: ["deep_fried", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Dầu ô-liu xịt/phết mỏng (dùng nồi chiên không dầu)",
            purchaseQuery: "dầu oliu nguyên chất",
            ratioHint: "Chỉ dùng 1 thìa cà phê (5ml)",
            cookingTip: "Phết mỏng dầu ô-liu lên mặt gà và nướng nồi chiên không dầu thay vì chiên ngập dầu.",
          },
        },
        {
          id: "gcnm-3",
          name: "Nước mắm",
          amount: 30,
          unit: "ml",
          displayQuantity: "2 thìa canh (30ml)",
          category: "seasoning",
          role: "Sốt áo gà",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "gcnm-4",
          name: "Đường cát trắng",
          amount: 25,
          unit: "g",
          displayQuantity: "25g (~2 thìa canh)",
          category: "seasoning",
          role: "Sốt áo gà",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "gcnm-5",
          name: "Tỏi băm",
          amount: 20,
          unit: "g",
          displayQuantity: "4 tép (20g)",
          category: "vegetable",
          role: "Tạo mùi thơm",
          purchaseQuery: "tỏi tươi",
          riskTags: [],
        },
        {
          id: "gcnm-6",
          name: "Ớt tươi",
          amount: 1,
          unit: "quả",
          displayQuantity: "1 quả băm nhỏ",
          category: "vegetable",
          role: "Tạo vị cay",
          purchaseQuery: "ớt tươi",
          riskTags: ["spicy_irritant"],
        },
        {
          id: "gcnm-7",
          name: "Rau xà lách & dưa leo ăn kèm",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "vegetable",
          role: "Rau ăn kèm",
          purchaseQuery: "xà lách dưa leo tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế và làm ráo thịt gà",
          instruction:
            "Rửa sạch cánh/đùi gà với nước muối loãng, khứa nhẹ vài đường rồi thấm thật khô bằng giấy bếp.",
          relatedIngredientIds: ["gcnm-1"],
        },
        {
          stepNumber: 2,
          title: "Chiên gà vàng giòn",
          instruction:
            "Đun nóng dầu ăn ngập chảo, chiên gà trên lửa vừa 10–12 phút đến khi da vàng giòn rồi vớt ra giấy thấm dầu.",
          relatedIngredientIds: ["gcnm-1", "gcnm-2"],
        },
        {
          stepNumber: 3,
          title: "Pha và rim sốt nước mắm tỏi ớt",
          instruction:
            "Pha nước mắm, đường cát và 2 thìa nước lọc. Phi thơm tỏi và ớt tươi trên chảo sạch, đổ sốt vào đun sệt rồi thả gà vào đảo nhanh 2 phút cho sốt áo đều.",
          relatedIngredientIds: ["gcnm-1", "gcnm-3", "gcnm-4", "gcnm-5", "gcnm-6"],
        },
        {
          stepNumber: 4,
          title: "Trình bày cùng rau xanh",
          instruction:
            "Xếp gà ra đĩa cùng rau xà lách và dưa leo thái lát, dùng nóng.",
          relatedIngredientIds: ["gcnm-7"],
        },
      ],
    },
  },
  {
    aliases: ["mi xao hai san", "my xao hai san", "mi xao tom muc"],
    tag: "Món xào nhanh",
    recipe: {
      dishName: "Mì xào hải sản rau cải",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 15,
      summary:
        "Mì xào giòn mềm cùng tôm sú, mực ống tươi, cải thìa và cà rốt thấm đẫm sốt dầu hào nước tương đậm đà.",
      ingredients: [
        {
          id: "mx-1",
          name: "Mì trứng (hoặc mì gói)",
          amount: 200,
          unit: "g",
          displayQuantity: "200g (2 vắt)",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "mì trứng khô",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "mx-2",
          name: "Tôm sú tươi",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "tôm sú tươi",
          riskTags: ["shellfish_seafood", "high_purine", "high_cholesterol"],
        },
        {
          id: "mx-3",
          name: "Mực ống tươi",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "mực ống tươi",
          riskTags: ["shellfish_seafood", "high_purine", "high_cholesterol"],
        },
        {
          id: "mx-4",
          name: "Cải thìa tươi",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          category: "vegetable",
          role: "Rau xào",
          purchaseQuery: "cải thìa tươi",
          riskTags: [],
        },
        {
          id: "mx-5",
          name: "Cà rốt",
          amount: 80,
          unit: "g",
          displayQuantity: "1/2 củ (80g)",
          category: "vegetable",
          role: "Rau xào",
          purchaseQuery: "cà rốt tươi",
          riskTags: [],
        },
        {
          id: "mx-6",
          name: "Dầu hào & nước tương",
          amount: 30,
          unit: "ml",
          displayQuantity: "1 thìa canh dầu hào + 1 thìa canh nước tương",
          category: "seasoning",
          role: "Sốt xào",
          purchaseQuery: "dầu hào nước tương",
          riskTags: ["high_sodium"],
        },
        {
          id: "mx-7",
          name: "Dầu ăn",
          amount: 20,
          unit: "ml",
          displayQuantity: "1.5 thìa canh",
          category: "oil_fat",
          role: "Xào nguyên liệu",
          purchaseQuery: "dầu ăn thực vật",
          riskTags: [],
        },
        {
          id: "mx-8",
          name: "Tỏi & tiêu đen",
          amount: 10,
          unit: "g",
          displayQuantity: "3 tép tỏi + 1/2 thìa tiêu",
          category: "seasoning",
          role: "Tạo mùi thơm",
          purchaseQuery: "tỏi tươi tiêu đen",
          riskTags: ["acidic_irritant"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Trụng mì và sơ chế hải sản, rau củ",
          instruction:
            "Trụng mì trong nước sôi 2 phút rồi xả nước lạnh để ráo. Bóc vỏ tôm, làm sạch mực cắt khoanh; rửa sạch cải thìa và tỉa lát cà rốt.",
          relatedIngredientIds: ["mx-1", "mx-2", "mx-3", "mx-4", "mx-5"],
        },
        {
          stepNumber: 2,
          title: "Xào chín hải sản",
          instruction:
            "Phi thơm một nửa tỏi với dầu ăn, cho tôm và mực vào xào lửa lớn 2 phút cho săn lại rồi trút ra đĩa riêng.",
          relatedIngredientIds: ["mx-2", "mx-3", "mx-7", "mx-8"],
        },
        {
          stepNumber: 3,
          title: "Xào rau và trộn mì thấm sốt",
          instruction:
            "Xào cà rốt và cải thìa 2 phút, cho mì cùng hải sản trở lại chảo, rưới hỗn hợp dầu hào và nước tương, đảo đều tay 2 phút rồi rắc tiêu đen và tắt bếp.",
          relatedIngredientIds: ["mx-1", "mx-4", "mx-5", "mx-6", "mx-8"],
        },
      ],
    },
  },
  {
    aliases: ["ca kho to", "ca basa kho to", "ca loc kho to"],
    tag: "Món kho cơm nhà",
    recipe: {
      dishName: "Cá kho tộ tóp mỡ tiêu ớt",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 30,
      summary:
        "Cá tươi kho keo trong tộ đất cùng nước màu cánh gián, tóp mỡ béo thơm, tiêu xay và ớt sừng đậm vị đưa cơm.",
      ingredients: [
        {
          id: "ckt-1",
          name: "Cá lóc (hoặc cá basa cắt khúc)",
          amount: 400,
          unit: "g",
          displayQuantity: "400g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "cá lóc cắt khúc tươi",
          riskTags: [],
        },
        {
          id: "ckt-2",
          name: "Tóp mỡ (mỡ heo thắng)",
          amount: 50,
          unit: "g",
          displayQuantity: "50g",
          category: "oil_fat",
          role: "Tạo độ béo thơm",
          purchaseQuery: "mỡ heo tươi",
          riskTags: ["high_saturated_fat"],
        },
        {
          id: "ckt-3",
          name: "Nước màu đường & đường cát",
          amount: 20,
          unit: "g",
          displayQuantity: "1.5 thìa canh",
          category: "seasoning",
          role: "Tạo màu & ngọt",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "ckt-4",
          name: "Nước mắm",
          amount: 30,
          unit: "ml",
          displayQuantity: "2 thìa canh (30ml)",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "ckt-5",
          name: "Tiêu đen xay",
          amount: 5,
          unit: "g",
          displayQuantity: "1 thìa cà phê",
          category: "seasoning",
          role: "Tạo hương cay ấm",
          purchaseQuery: "tiêu đen xay",
          riskTags: ["acidic_irritant"],
        },
        {
          id: "ckt-6",
          name: "Ớt tươi",
          amount: 2,
          unit: "quả",
          displayQuantity: "2 quả",
          category: "vegetable",
          role: "Tạo cay",
          purchaseQuery: "ớt tươi",
          riskTags: ["spicy_irritant"],
        },
        {
          id: "ckt-7",
          name: "Hành lá & hành tím",
          amount: 40,
          unit: "g",
          displayQuantity: "40g",
          category: "vegetable",
          role: "Tạo thơm",
          purchaseQuery: "hành lá hành tím",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế và ướp cá",
          instruction:
            "Rửa sạch cá, để ráo. Ướp cá với hành tím băm, nước mắm, đường, nước màu đường và nửa lượng tiêu đen trong 15 phút.",
          relatedIngredientIds: ["ckt-1", "ckt-3", "ckt-4", "ckt-5", "ckt-7"],
        },
        {
          stepNumber: 2,
          title: "Kho cá nhỏ lửa trong nồi/tộ",
          instruction:
            "Xếp cá vào nồi, đun sôi rồi thêm 100ml nước ấm, thả tóp mỡ và ớt tươi vào kho liu riu 20–25 phút cho nước kho sánh lại.",
          relatedIngredientIds: ["ckt-1", "ckt-2", "ckt-6"],
        },
        {
          stepNumber: 3,
          title: "Hoàn thiện với hành lá và tiêu",
          instruction:
            "Rắc phần tiêu đen còn lại và hành lá cắt khúc lên mặt cá rồi tắt bếp, dùng nóng.",
          relatedIngredientIds: ["ckt-5", "ckt-7"],
        },
      ],
    },
  },
  {
    aliases: ["bo luc lac", "bo luc lac khoai tay chien", "thit bo luc lac"],
    tag: "Món áp chảo",
    recipe: {
      dishName: "Bò lúc lắc khoai tây chiên",
      servings: 2,
      prepTimeMinutes: 15,
      cookTimeMinutes: 20,
      summary:
        "Thịt thăn bò cắt quân cờ áp chảo lửa lớn cùng ớt chuông, hành tây và bơ lạt, ăn kèm khoai tây chiên giòn.",
      ingredients: [
        {
          id: "bll-1",
          name: "Thịt thăn bò",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt thăn bò tươi",
          riskTags: ["red_meat"],
        },
        {
          id: "bll-2",
          name: "Khoai tây",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          category: "starch",
          role: "Ăn kèm",
          purchaseQuery: "khoai tây tươi",
          riskTags: ["high_gi_carb", "high_potassium", "deep_fried"],
        },
        {
          id: "bll-3",
          name: "Bơ lạt (bơ động vật)",
          amount: 20,
          unit: "g",
          displayQuantity: "20g",
          category: "dairy",
          role: "Tạo mùi béo",
          purchaseQuery: "bơ lạt",
          riskTags: ["high_saturated_fat", "full_fat_dairy"],
        },
        {
          id: "bll-4",
          name: "Ớt chuông đỏ & xanh",
          amount: 150,
          unit: "g",
          displayQuantity: "1 quả (150g)",
          category: "vegetable",
          role: "Rau xào",
          purchaseQuery: "ớt chuông tươi",
          riskTags: [],
        },
        {
          id: "bll-5",
          name: "Hành tây",
          amount: 100,
          unit: "g",
          displayQuantity: "1 củ nhỏ (100g)",
          category: "vegetable",
          role: "Rau xào",
          purchaseQuery: "hành tây tươi",
          riskTags: [],
        },
        {
          id: "bll-6",
          name: "Dầu hào & nước tương",
          amount: 25,
          unit: "ml",
          displayQuantity: "1 thìa canh dầu hào + 1 thìa cà phê nước tương",
          category: "seasoning",
          role: "Sốt ướp",
          purchaseQuery: "dầu hào nước tương",
          riskTags: ["high_sodium"],
        },
        {
          id: "bll-7",
          name: "Đường cát",
          amount: 10,
          unit: "g",
          displayQuantity: "2 thìa cà phê",
          category: "seasoning",
          role: "Cân vị",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế và ướp thịt bò",
          instruction:
            "Cắt thịt thăn bò khối vuông 2cm, ướp với dầu hào, nước tương và đường trong 15 phút. Cắt miếng vuông ớt chuông và hành tây.",
          relatedIngredientIds: ["bll-1", "bll-4", "bll-5", "bll-6", "bll-7"],
        },
        {
          stepNumber: 2,
          title: "Chiên hoặc nướng khoai tây",
          instruction:
            "Gọt vỏ khoai tây cắt thanh, chiên vàng giòn (hoặc nướng nồi chiên không dầu 180°C 15 phút) rồi vớt ráo.",
          relatedIngredientIds: ["bll-2"],
        },
        {
          stepNumber: 3,
          title: "Áp chảo bò lúc lắc cùng rau củ",
          instruction:
            "Làm nóng chảo lớn, xào nhanh ớt chuông và hành tây 1 phút rồi cho ra đĩa. Đun chảy bơ lạt, áp chảo thịt bò lửa lớn 2 phút cho xém cạnh mềm ngọt rồi trộn chung rau củ, bày cùng khoai tây.",
          relatedIngredientIds: ["bll-1", "bll-3", "bll-4", "bll-5"],
        },
      ],
    },
  },
  {
    aliases: ["canh kho qua nhoi thit", "canh muop dang nhoi thit", "canh kho qua"],
    tag: "Canh thanh nhiệt",
    recipe: {
      dishName: "Canh khổ qua nhồi thịt",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 30,
      summary:
        "Canh khổ qua (mướp đắng) thanh mát nhồi nhân thịt heo nạc băm, mộc nhĩ và hành lá — rất ít đường và chất béo.",
      ingredients: [
        {
          id: "kq-1",
          name: "Khổ qua (mướp đắng) tươi",
          amount: 300,
          unit: "g",
          displayQuantity: "2 trái (300g)",
          category: "vegetable",
          role: "Nguyên liệu chính",
          purchaseQuery: "khổ qua tươi",
          riskTags: [],
        },
        {
          id: "kq-2",
          name: "Thịt nạc vai heo băm",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nhân nhồi",
          purchaseQuery: "thịt heo nạc xay tươi",
          riskTags: ["red_meat"],
        },
        {
          id: "kq-3",
          name: "Nấm mèo (mộc nhĩ) khô",
          amount: 15,
          unit: "g",
          displayQuantity: "15g",
          category: "vegetable",
          role: "Nhân nhồi",
          purchaseQuery: "nấm mèo khô",
          riskTags: [],
        },
        {
          id: "kq-4",
          name: "Hành lá & ngò rí",
          amount: 30,
          unit: "g",
          displayQuantity: "30g",
          category: "vegetable",
          role: "Rau thơm",
          purchaseQuery: "hành lá ngò rí",
          riskTags: [],
        },
        {
          id: "kq-5",
          name: "Hạt nêm & nước mắm",
          amount: 10,
          unit: "ml",
          displayQuantity: "1 thìa cà phê hạt nêm + 1 thìa cà phê nước mắm",
          category: "seasoning",
          role: "Gia vị nêm nhẹ",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế khổ qua và trộn nhân",
          instruction:
            "Cắt khúc khổ qua, moi sạch ruột trắng để giảm đắng. Ngâm nở mộc nhĩ thái nhỏ, trộn đều với thịt nạc băm, đầu hành và một phần gia vị.",
          relatedIngredientIds: ["kq-1", "kq-2", "kq-3", "kq-4", "kq-5"],
        },
        {
          stepNumber: 2,
          title: "Nhồi thịt và hầm mềm",
          instruction:
            "Nhồi chặt nhân thịt vào từng khúc khổ qua. Đun sôi 1 lít nước, thả khổ qua vào hầm lửa nhỏ 25 phút, vớt bọt thường xuyên cho nước canh trong.",
          relatedIngredientIds: ["kq-1", "kq-2"],
        },
        {
          stepNumber: 3,
          title: "Nêm nhẹ và thưởng thức",
          instruction:
            "Nêm nhẹ gia vị vừa ăn, thả hành lá và ngò rí cắt khúc rồi tắt bếp.",
          relatedIngredientIds: ["kq-4", "kq-5"],
        },
      ],
    },
  },
  {
    aliases: [
      "uc ga ap chao bong cai xanh",
      "uc ga ap chao",
      "salad uc ga",
      "com gao lut uc ga",
    ],
    tag: "Thực đơn an toàn mẫu",
    recipe: {
      dishName: "Ức gà áp chảo bông cải xanh & gạo lứt",
      servings: 2,
      prepTimeMinutes: 10,
      cookTimeMinutes: 20,
      summary:
        "Bữa ăn cân bằng giàu đạm nạc, chất xơ và chất béo tốt từ dầu ô-liu, không đường tinh luyện và cực ít natri.",
      ingredients: [
        {
          id: "ug-1",
          name: "Ức gà phi lê không da",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          category: "protein",
          role: "Đạm nạc chính",
          purchaseQuery: "ức gà phi lê không da",
          riskTags: [],
        },
        {
          id: "ug-2",
          name: "Bông cải xanh (súp lơ xanh)",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          category: "vegetable",
          role: "Rau xanh giàu chất xơ",
          purchaseQuery: "bông cải xanh tươi",
          riskTags: [],
        },
        {
          id: "ug-3",
          name: "Gạo lứt nguyên cám",
          amount: 140,
          unit: "g",
          displayQuantity: "140g (nấu 2 chén nhỏ)",
          category: "starch",
          role: "Tinh bột GI thấp",
          purchaseQuery: "gạo lứt hữu cơ",
          riskTags: [],
        },
        {
          id: "ug-4",
          name: "Dầu ô-liu nguyên chất",
          amount: 10,
          unit: "ml",
          displayQuantity: "2 thìa cà phê (10ml)",
          category: "oil_fat",
          role: "Chất béo tốt",
          purchaseQuery: "dầu oliu nguyên chất",
          riskTags: [],
        },
        {
          id: "ug-5",
          name: "Gừng tươi, hành lá & thảo mộc khô (lá hương thảo/oregano)",
          amount: 20,
          unit: "g",
          displayQuantity: "20g",
          category: "vegetable",
          role: "Tạo mùi thơm không muối",
          purchaseQuery: "gừng tươi hành lá",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nấu cơm gạo lứt và sơ chế ức gà",
          instruction:
            "Ngâm gạo lứt 30 phút rồi nấu chín mềm. Cắt đôi miếng ức gà theo chiều ngang cho đều độ dày, ướp với gừng băm, thảo mộc và 1 thìa cà phê dầu ô-liu trong 10 phút.",
          relatedIngredientIds: ["ug-1", "ug-3", "ug-4", "ug-5"],
        },
        {
          stepNumber: 2,
          title: "Hấp bông cải xanh giữ dưỡng chất",
          instruction:
            "Tách bông cải xanh thành miếng vừa ăn, rửa sạch và hấp cách thủy 5–6 phút đến khi xanh mướt, chín giòn.",
          relatedIngredientIds: ["ug-2"],
        },
        {
          stepNumber: 3,
          title: "Áp chảo ức gà mọng nước",
          instruction:
            "Làm nóng chảo chống dính với 1 thìa cà phê dầu ô-liu còn lại, áp chảo mỗi mặt ức gà 3–4 phút trên lửa vừa, đậy nắp 2 phút để thịt chín đều mà không khô. Dọn kèm cơm gạo lứt và bông cải xanh.",
          relatedIngredientIds: ["ug-1", "ug-2", "ug-3", "ug-4"],
        },
      ],
    },
  },
  {
    aliases: [
      "bun dau mam tom",
      "bun dau",
      "bun dau thap cam",
      "bun dau cha com",
    ],
    tag: "Đặc sản Hà Nội",
    recipe: {
      dishName: "Bún đậu mắm tôm thập cẩm",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 25,
      summary:
        "Mẹt bún đậu truyền thống gồm bún lá, đậu phụ chiên giòn, thịt chân giò luộc, chả cốm, rau kinh giới/tía tô/dưa leo và chén mắm tôm đánh bông với tắc, đường, ớt (không dùng tôm tươi).",
      ingredients: [
        {
          id: "bdmt-1",
          name: "Bún lá (bún tươi ép miếng)",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bún lá tươi",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "bdmt-2",
          name: "Đậu phụ trắng chiên ngập dầu",
          amount: 300,
          unit: "g",
          displayQuantity: "2 bìa lớn (300g)",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "đậu hũ trắng tươi",
          riskTags: ["deep_fried"],
          aiSuggestedSubstitute: {
            name: "Đậu phụ trắng áp chảo hoặc nồi chiên không dầu",
            purchaseQuery: "đậu hũ trắng tươi",
            ratioHint: "Thay 1:1 (300g đậu phụ, xịt 1 thìa cà phê dầu ô-liu)",
            cookingTip:
              "Cắt đậu phụ miếng vuông, xịt lớp dầu ô-liu rất mỏng rồi nướng nồi chiên không dầu 180°C trong 12–15 phút để vỏ vẫn giòn mà giảm tới 80% dầu béo.",
          },
        },
        {
          id: "bdmt-3",
          name: "Thịt chân giò heo luộc (có da & mỡ)",
          amount: 220,
          unit: "g",
          displayQuantity: "220g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt chân giò heo tươi",
          riskTags: ["red_meat", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Thịt nạc thăn heo luộc hoặc ức gà luộc bỏ da",
            purchaseQuery: "thịt nạc thăn heo tươi",
            ratioHint: "Thay 1:1 (220g)",
            cookingTip:
              "Luộc thịt nạc với hành tím và gừng đập dập rồi thái lát mỏng ngang thớ cho mềm ngọt.",
          },
        },
        {
          id: "bdmt-4",
          name: "Chả cốm chiên",
          amount: 120,
          unit: "g",
          displayQuantity: "120g",
          category: "protein",
          role: "Topping truyền thống",
          purchaseQuery: "chả cốm",
          riskTags: ["processed_meat", "high_sodium", "deep_fried"],
          isOptional: true,
          aiSuggestedSubstitute: {
            name: "Đậu phụ hấp hoặc trứng luộc (lượng vừa)",
            purchaseQuery: "đậu hũ trắng tươi",
            ratioHint: "Bỏ chả cốm công nghiệp hoặc thay bằng 100g đậu phụ nướng",
            cookingTip:
              "Chả cốm chế biến sẵn chứa nhiều muối và phụ gia phốt-pho; ưu tiên nguyên liệu tươi tự nấu.",
          },
        },
        {
          id: "bdmt-5",
          name: "Mắm tôm nguyên chất",
          amount: 25,
          unit: "g",
          displayQuantity: "2 thìa canh (25g)",
          category: "seasoning",
          role: "Nước chấm đặc trưng",
          purchaseQuery: "mắm tôm",
          riskTags: ["fermented_salty", "high_sodium", "high_purine"],
          aiSuggestedSubstitute: {
            name: "Nước tương giảm muối pha tỏi, chanh và chút gừng",
            purchaseQuery: "nước tương ít muối",
            ratioHint: "2 thìa canh nước tương ít muối pha loãng với 2 thìa nước ấm",
            cookingTip:
              "Nước tương giảm muối pha chút nước ấm và gừng tỏi giúp chấm bún đậu thơm ngon mà giảm mạnh natri và purin.",
          },
        },
        {
          id: "bdmt-6",
          name: "Đường cát trắng (pha mắm tôm)",
          amount: 15,
          unit: "g",
          displayQuantity: "1 thìa canh (15g)",
          category: "seasoning",
          role: "Cân bằng vị mắm",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "bdmt-7",
          name: "Quả tắc (quất) & ớt tươi",
          amount: 25,
          unit: "g",
          displayQuantity: "2 quả tắc + 1 quả ớt",
          category: "fruit",
          role: "Tạo vị chua cay cho nước chấm",
          purchaseQuery: "tắc tươi ớt tươi",
          riskTags: ["acidic_irritant", "spicy_irritant"],
          isOptional: true,
        },
        {
          id: "bdmt-8",
          name: "Dưa leo, rau kinh giới, tía tô & rau mùi",
          amount: 200,
          unit: "g",
          displayQuantity: "200g",
          category: "vegetable",
          role: "Rau sống ăn kèm",
          purchaseQuery: "dưa leo rau kinh giới tía tô",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Luộc thịt chân giò và sơ chế rau sống",
          instruction:
            "Rửa sạch thịt chân giò, buộc gọn rồi luộc chín khoảng 25 phút với vài lát gừng, vớt ngâm nước lạnh cho giòn rồi thái lát mỏng. Nhặt rửa sạch rau kinh giới, tía tô và cắt lát dưa leo.",
          relatedIngredientIds: ["bdmt-3", "bdmt-8"],
        },
        {
          stepNumber: 2,
          title: "Chiên đậu phụ và chả cốm",
          instruction:
            "Cắt đậu phụ miếng vuông vừa ăn, chiên vàng giòn các mặt cùng chả cốm rồi vớt ra giấy thấm dầu.",
          relatedIngredientIds: ["bdmt-2", "bdmt-4"],
        },
        {
          stepNumber: 3,
          title: "Pha mắm tôm chấm",
          instruction:
            "Cho mắm tôm ra chén, thêm đường cát, vắt nước cốt tắc và đánh mạnh tay đến khi nổi bọt trắng mịn, thêm ớt cắt lát.",
          relatedIngredientIds: ["bdmt-5", "bdmt-6", "bdmt-7"],
        },
        {
          stepNumber: 4,
          title: "Trình bày mẹt bún đậu",
          instruction:
            "Cắt bún lá thành miếng vừa ăn, xếp lên mẹt cùng đậu phụ, thịt luộc, chả cốm, dưa leo và rau thơm; dọn kèm chén nước chấm.",
          relatedIngredientIds: ["bdmt-1", "bdmt-2", "bdmt-3", "bdmt-4", "bdmt-8"],
        },
      ],
    },
  },
  {
    aliases: ["bun cha", "bun cha ha noi", "bun cha nuong"],
    tag: "Đặc sản Hà Nội",
    recipe: {
      dishName: "Bún chả Hà Nội",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 25,
      cookTimeMinutes: 20,
      summary:
        "Thịt ba chỉ và chả băm nướng than thơm lừng, ăn kèm bún tươi, dưa góp đu đủ cà rốt, rau sống và nước mắm pha chua ngọt.",
      ingredients: [
        {
          id: "bchn-1",
          name: "Thịt ba chỉ heo nướng",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt ba chỉ heo tươi",
          riskTags: ["red_meat", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Thịt nạc vai lọc mỡ hoặc ức gà nướng mật thảo mộc",
            purchaseQuery: "thịt nạc vai heo tươi",
            ratioHint: "Thay 1:1 (250g)",
            cookingTip: "Nướng bằng nồi chiên không dầu để tránh khói cháy khét và giảm mỡ bão hòa.",
          },
        },
        {
          id: "bchn-2",
          name: "Thịt nạc vai băm làm chả viên",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt nạc vai băm",
          riskTags: ["red_meat"],
        },
        {
          id: "bchn-3",
          name: "Bún tươi sợi nhỏ",
          amount: 350,
          unit: "g",
          displayQuantity: "350g",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bún tươi",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "bchn-4",
          name: "Đường cát trắng (ướp thịt & pha nước chấm)",
          amount: 30,
          unit: "g",
          displayQuantity: "2 thìa canh (30g)",
          category: "seasoning",
          role: "Gia vị tạo ngọt",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "bchn-5",
          name: "Nước mắm nguyên chất",
          amount: 35,
          unit: "ml",
          displayQuantity: "2.5 thìa canh (35ml)",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "bchn-6",
          name: "Giấm gạo, tỏi & ớt tươi",
          amount: 30,
          unit: "ml",
          displayQuantity: "2 thìa canh giấm + tỏi ớt",
          category: "seasoning",
          role: "Pha nước chấm & dưa góp",
          purchaseQuery: "giấm gạo tỏi ớt",
          riskTags: ["acidic_irritant", "spicy_irritant"],
        },
        {
          id: "bchn-7",
          name: "Đu đủ xanh, cà rốt & rau sống ăn kèm",
          amount: 250,
          unit: "g",
          displayQuantity: "250g",
          category: "vegetable",
          role: "Rau sống & dưa góp",
          purchaseQuery: "rau sống xà lách cà rốt",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Ướp thịt miếng và nặn chả viên",
          instruction:
            "Thái lát mỏng thịt ba chỉ, trộn thịt băm với hành tỏi băm, nước mắm và đường cát; nặn chả viên dẹt và ướp 20 phút.",
          relatedIngredientIds: ["bchn-1", "bchn-2", "bchn-4", "bchn-5"],
        },
        {
          stepNumber: 2,
          title: "Nướng chả chín vàng",
          instruction:
            "Nướng thịt và chả viên trên bếp than hoặc nồi chiên không dầu ở 180°C khoảng 12–15 phút đến khi vàng thơm, tránh để cháy cạnh.",
          relatedIngredientIds: ["bchn-1", "bchn-2"],
        },
        {
          stepNumber: 3,
          title: "Pha nước chấm ấm và dưa góp",
          instruction:
            "Đun ấm hỗn hợp nước lọc, nước mắm, đường và giấm gạo; thả đu đủ xanh và cà rốt thái mỏng vào ngâm, thêm tỏi ớt băm.",
          relatedIngredientIds: ["bchn-4", "bchn-5", "bchn-6", "bchn-7"],
        },
        {
          stepNumber: 4,
          title: "Dọn kèm bún và rau sống",
          instruction:
            "Cho thịt nướng vào bát nước chấm ấm, dọn kèm bún tươi và đĩa rau sống rửa sạch.",
          relatedIngredientIds: ["bchn-3", "bchn-7"],
        },
      ],
    },
  },
  {
    aliases: [
      "com tam",
      "com tam suon bi cha",
      "com suon bi cha",
      "com suon nuong",
    ],
    tag: "Món cơm phổ biến",
    recipe: {
      dishName: "Cơm tấm sườn bì chả",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 25,
      cookTimeMinutes: 30,
      summary:
        "Đĩa cơm tấm Sài Gòn đầy đặn với sườn cốt lết nướng mật ong, chả trứng hấp, mỡ hành, đồ chua và nước mắm chua ngọt.",
      ingredients: [
        {
          id: "ct-1",
          name: "Gạo tấm trắng (cơm tấm)",
          amount: 240,
          unit: "g",
          displayQuantity: "240g gạo (2 đĩa cơm)",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "gạo tấm",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "ct-2",
          name: "Sườn cốt lết heo",
          amount: 300,
          unit: "g",
          displayQuantity: "2 miếng (300g)",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "sườn cốt lết heo tươi",
          riskTags: ["red_meat", "high_saturated_fat"],
        },
        {
          id: "ct-3",
          name: "Trứng gà & thịt băm làm chả trứng",
          amount: 140,
          unit: "g",
          displayQuantity: "2 quả trứng + 40g thịt băm",
          category: "protein",
          role: "Topping",
          purchaseQuery: "trứng gà tươi",
          riskTags: ["high_cholesterol"],
        },
        {
          id: "ct-4",
          name: "Mật ong & đường cát trắng (ướp sườn & nước mắm)",
          amount: 30,
          unit: "g",
          displayQuantity: "2 thìa canh (30g)",
          category: "seasoning",
          role: "Gia vị tạo ngọt",
          purchaseQuery: "đường cát trắng",
          riskTags: ["high_sugar"],
        },
        {
          id: "ct-5",
          name: "Nước mắm & dầu hào",
          amount: 30,
          unit: "ml",
          displayQuantity: "2 thìa canh (30ml)",
          category: "seasoning",
          role: "Gia vị mặn",
          purchaseQuery: "nước mắm",
          riskTags: ["high_sodium"],
        },
        {
          id: "ct-6",
          name: "Mỡ heo / dầu làm mỡ hành",
          amount: 25,
          unit: "ml",
          displayQuantity: "25ml",
          category: "oil_fat",
          role: "Mỡ hành rưới cơm",
          purchaseQuery: "dầu ăn thực vật",
          riskTags: ["high_saturated_fat"],
        },
        {
          id: "ct-7",
          name: "Dưa leo, cà chua & đồ chua củ cải cà rốt",
          amount: 150,
          unit: "g",
          displayQuantity: "150g",
          category: "vegetable",
          role: "Rau ăn kèm",
          purchaseQuery: "dưa leo cà chua tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nấu cơm tấm và ướp sườn cốt lết",
          instruction:
            "Vo nhẹ gạo tấm và nấu chín tơi. Dần nhẹ sườn cốt lết, ướp với hành tỏi băm, nước mắm, dầu hào và đường/mật ong trong 20 phút.",
          relatedIngredientIds: ["ct-1", "ct-2", "ct-4", "ct-5"],
        },
        {
          stepNumber: 2,
          title: "Hấp chả trứng và nướng sườn",
          instruction:
            "Trộn trứng với thịt băm, mộc nhĩ, bún tàu rồi hấp chín 15 phút. Nướng sườn ở 180°C khoảng 12–15 phút cho vàng thơm.",
          relatedIngredientIds: ["ct-2", "ct-3"],
        },
        {
          stepNumber: 3,
          title: "Làm mỡ hành, pha nước mắm và dọn đĩa",
          instruction:
            "Phi nóng dầu/mỡ tưới lên hành lá cắt nhỏ. Pha nước mắm chua ngọt rồi bày cơm, sườn nướng, chả trứng, dưa leo và đồ chua ra đĩa.",
          relatedIngredientIds: ["ct-4", "ct-5", "ct-6", "ct-7"],
        },
      ],
    },
  },
  {
    aliases: [
      "banh mi thit",
      "banh mi thap cam",
      "banh mi pate",
      "banh mi sai gon",
      "banh mi",
    ],
    tag: "Món ăn sáng phổ biến",
    recipe: {
      dishName: "Bánh mì thịt thập cẩm",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 10,
      cookTimeMinutes: 5,
      summary:
        "Ổ bánh mì giòn kẹp pate gan, chả lụa, thịt nguội, bơ trứng gà, dưa leo, ngò rí, đồ chua và tương ớt.",
      ingredients: [
        {
          id: "bm-1",
          name: "Bánh mì trắng ổ giòn",
          amount: 180,
          unit: "g",
          displayQuantity: "2 ổ (180g)",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bánh mì ổ",
          riskTags: ["high_gi_carb", "high_sodium"],
        },
        {
          id: "bm-2",
          name: "Pate gan heo",
          amount: 40,
          unit: "g",
          displayQuantity: "40g",
          category: "protein",
          role: "Nhân bánh mì",
          purchaseQuery: "pate gan",
          riskTags: ["organ_meat", "high_saturated_fat", "high_phosphorus", "high_sodium"],
        },
        {
          id: "bm-3",
          name: "Chả lụa & thịt nguội",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "protein",
          role: "Nhân chính",
          purchaseQuery: "chả lụa",
          riskTags: ["processed_meat", "high_sodium", "high_phosphorus"],
        },
        {
          id: "bm-4",
          name: "Sốt bơ trứng gà (mayonnaise)",
          amount: 25,
          unit: "g",
          displayQuantity: "25g",
          category: "oil_fat",
          role: "Sốt béo",
          purchaseQuery: "sốt mayonnaise",
          riskTags: ["high_saturated_fat", "high_cholesterol"],
        },
        {
          id: "bm-5",
          name: "Nước tương & tương ớt",
          amount: 20,
          unit: "ml",
          displayQuantity: "20ml",
          category: "seasoning",
          role: "Gia vị rưới",
          purchaseQuery: "tương ớt nước tương",
          riskTags: ["high_sodium", "spicy_irritant"],
        },
        {
          id: "bm-6",
          name: "Dưa leo, ngò rí & đồ chua cà rốt củ cải",
          amount: 90,
          unit: "g",
          displayQuantity: "90g",
          category: "vegetable",
          role: "Rau kẹp bánh mì",
          purchaseQuery: "dưa leo ngò rí tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Nướng giòn bánh mì và cắt nhân",
          instruction:
            "Làm nóng lại bánh mì cho giòn vỏ, rạch dọc thân bánh. Thái lát mỏng chả lụa, thịt nguội và dưa leo.",
          relatedIngredientIds: ["bm-1", "bm-3", "bm-6"],
        },
        {
          stepNumber: 2,
          title: "Phết sốt và kẹp nhân",
          instruction:
            "Phết pate gan và sốt bơ trứng lên ruột bánh, xếp chả lụa, thịt nguội, dưa leo, đồ chua và ngò rí, rưới nước tương cùng tương ớt.",
          relatedIngredientIds: ["bm-2", "bm-3", "bm-4", "bm-5", "bm-6"],
        },
      ],
    },
  },
  {
    aliases: [
      "redbull",
      "red bull",
      "nuoc tang luc redbull",
      "nuoc tang luc red bull",
      "bo huc",
      "nuoc tang luc bo huc",
      "nuoc tang luc",
    ],
    tag: "Đồ uống đóng lon",
    recipe: {
      dishName: "Nước tăng lực Red Bull (lon 250ml)",
      itemType: "beverage_packaged",
      servings: 1,
      prepTimeMinutes: 0,
      cookTimeMinutes: 0,
      summary:
        "Đồ uống tăng lực đóng lon (không chứa thịt bò hay thành phần động vật). Mỗi lon 250ml chứa khoảng 27g đường tinh luyện, 80mg caffeine, 1000mg taurine, natri và vitamin nhóm B.",
      ingredients: [
        {
          id: "rb-1",
          name: "Đường sucrose & glucose (đường tinh luyện)",
          amount: 27,
          unit: "g",
          displayQuantity: "27g (~6.5 thìa cà phê đường)",
          category: "seasoning",
          role: "Chất tạo ngọt chính",
          purchaseQuery: "đường tinh luyện",
          riskTags: ["high_sugar"],
          aiSuggestedSubstitute: {
            name: "Nước lọc lạnh hoặc nước khoáng chanh không đường",
            purchaseQuery: "nước khoáng không đường",
            ratioHint: "Thay 1 lon 250ml bằng 1 ly nước khoáng/trà không đường",
            cookingTip:
              "Nếu cần tỉnh táo, chọn nước lọc lạnh hoặc trà xanh nhạt không đường để tránh đường huyết tăng vọt.",
          },
        },
        {
          id: "rb-2",
          name: "Caffeine",
          amount: 80,
          unit: "mg",
          displayQuantity: "80mg / lon 250ml",
          category: "other",
          role: "Chất kích thích tỉnh táo",
          purchaseQuery: "nước tăng lực",
          riskTags: ["caffeine"],
        },
        {
          id: "rb-3",
          name: "Chất điều chỉnh độ axit (Axit citric E330) & Natri citrat (E331)",
          amount: 0.5,
          unit: "g",
          displayQuantity: "~200mg natri + axit citric",
          category: "seasoning",
          role: "Điều vị & bảo quản",
          purchaseQuery: "nước lọc tinh khiết",
          riskTags: ["high_sodium", "acidic_irritant"],
        },
        {
          id: "rb-4",
          name: "Taurine & Inositol",
          amount: 1000,
          unit: "mg",
          displayQuantity: "1000mg taurine + 50mg inositol",
          category: "other",
          role: "Axit amin bổ sung",
          purchaseQuery: "nước lọc tinh khiết",
          riskTags: [],
        },
        {
          id: "rb-5",
          name: "Vitamin nhóm B (B3, B5, B6, B12) & Nước tinh khiết",
          amount: 250,
          unit: "ml",
          displayQuantity: "250ml nền nước",
          category: "other",
          role: "Nền đồ uống",
          purchaseQuery: "nước lọc tinh khiết",
          riskTags: [],
        },
      ],
      steps: [],
    },
  },
  {
    aliases: [
      "tra sua",
      "tra sua tran chau",
      "tra sua tran chau duong den",
      "bubble tea",
      "milk tea",
    ],
    tag: "Đồ uống pha chế",
    recipe: {
      dishName: "Trà sữa trân châu đường đen (ly 500ml)",
      itemType: "drink_prepared",
      servings: 1,
      prepTimeMinutes: 5,
      cookTimeMinutes: 10,
      summary:
        "Đồ uống phổ biến gồm trà đen/ô-long pha bột kem béo, sữa đặc, siro đường đen và trân châu bột năng; hàm lượng đường tự do và chất béo bão hòa cao.",
      ingredients: [
        {
          id: "ts-1",
          name: "Siro đường đen & đường cát",
          amount: 35,
          unit: "g",
          displayQuantity: "35g (~8 thìa cà phê đường)",
          category: "seasoning",
          role: "Tạo ngọt chính",
          purchaseQuery: "siro đường đen",
          riskTags: ["high_sugar"],
        },
        {
          id: "ts-2",
          name: "Trân châu bột năng nấu đường đen",
          amount: 70,
          unit: "g",
          displayQuantity: "70g",
          category: "starch",
          role: "Topping tinh bột",
          purchaseQuery: "trân châu đường đen",
          riskTags: ["high_gi_carb", "high_sugar"],
          aiSuggestedSubstitute: {
            name: "Hạt chia hoặc thạch nha đam không đường",
            purchaseQuery: "hạt chia hữu cơ",
            ratioHint: "Thay trân châu bằng 1 thìa hạt chia ngâm nở",
            cookingTip: "Hạt chia bổ sung chất xơ giúp làm chậm hấp thu đường.",
          },
        },
        {
          id: "ts-3",
          name: "Bột kem béo thực vật / Sữa nguyên kem & sữa đặc",
          amount: 120,
          unit: "ml",
          displayQuantity: "120ml",
          category: "dairy",
          role: "Tạo độ béo ngậy",
          purchaseQuery: "sữa đặc bột kem béo",
          riskTags: ["high_saturated_fat", "full_fat_dairy", "high_sugar"],
          aiSuggestedSubstitute: {
            name: "Sữa tươi tách béo không đường hoặc sữa hạnh nhân không đường",
            purchaseQuery: "sữa tươi tách béo không đường",
            ratioHint: "Thay 1:1 (120ml)",
            cookingTip: "Dùng sữa tươi tách béo không đường thay cho bột kem béo và sữa đặc.",
          },
        },
        {
          id: "ts-4",
          name: "Cốt trà đen / trà ô-long đặc (chứa caffeine)",
          amount: 200,
          unit: "ml",
          displayQuantity: "200ml (~50mg caffeine)",
          category: "other",
          role: "Nền trà",
          purchaseQuery: "trà ô long túi lọc",
          riskTags: ["caffeine"],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Ủ trà và nấu trân châu",
          instruction:
            "Ủ trà đen hoặc ô-long với nước nóng 5 phút rồi lọc bã. Luộc trân châu chín mềm và trộn với siro đường đen.",
          relatedIngredientIds: ["ts-1", "ts-2", "ts-4"],
        },
        {
          stepNumber: 2,
          title: "Pha trà sữa và thêm đá",
          instruction:
            "Khuấy tan bột kem béo/sữa đặc vào cốt trà nóng, cho đá viên và trân châu vào ly rồi thưởng thức.",
          relatedIngredientIds: ["ts-1", "ts-2", "ts-3", "ts-4"],
        },
      ],
    },
  },
  {
    aliases: [
      "ca phe sua da",
      "ca phe sua",
      "bac xiu",
      "vietnamese iced coffee",
      "coffee",
    ],
    tag: "Đồ uống pha chế",
    recipe: {
      dishName: "Cà phê sữa đá (ly 250ml)",
      itemType: "drink_prepared",
      servings: 1,
      prepTimeMinutes: 5,
      cookTimeMinutes: 0,
      summary:
        "Cà phê phin đậm vị pha cùng sữa đặc có đường và đá viên; chứa lượng caffeine và đường tự do đáng kể.",
      ingredients: [
        {
          id: "cf-1",
          name: "Cà phê phin đậm (chứa caffeine)",
          amount: 60,
          unit: "ml",
          displayQuantity: "60ml (~100mg caffeine)",
          category: "other",
          role: "Nền cà phê",
          purchaseQuery: "cà phê rang xay nguyên chất",
          riskTags: ["caffeine"],
        },
        {
          id: "cf-2",
          name: "Sữa đặc có đường",
          amount: 40,
          unit: "g",
          displayQuantity: "2.5 thìa canh (40g)",
          category: "dairy",
          role: "Tạo ngọt và béo",
          purchaseQuery: "sữa đặc có đường",
          riskTags: ["high_sugar", "full_fat_dairy", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Sữa tươi tách béo không đường (hoặc sữa hạt không đường)",
            purchaseQuery: "sữa tươi tách béo không đường",
            ratioHint: "Thay 40g sữa đặc bằng 60ml sữa tươi tách béo không đường",
            cookingTip: "Giữ được vị béo nhẹ kiểu latte mà cắt bỏ gần như toàn bộ đường tinh luyện.",
          },
        },
        {
          id: "cf-3",
          name: "Đá viên tinh khiết",
          amount: 120,
          unit: "g",
          displayQuantity: "120g",
          category: "other",
          role: "Làm lạnh",
          purchaseQuery: "nước lọc tinh khiết",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Pha cà phê phin",
          instruction:
            "Tráng phin bằng nước sôi, cho bột cà phê vào ủ 1 phút rồi châm nước nóng để cà phê nhỏ giọt chậm.",
          relatedIngredientIds: ["cf-1"],
        },
        {
          stepNumber: 2,
          title: "Khuấy sữa đặc và thêm đá",
          instruction:
            "Khuấy đều cốt cà phê nóng với sữa đặc, sau đó cho đá viên vào ly.",
          relatedIngredientIds: ["cf-1", "cf-2", "cf-3"],
        },
      ],
    },
  },
  {
    aliases: [
      "hainanese chicken rice",
      "chicken rice",
      "com ga hai nam",
      "com ga singapore",
    ],
    tag: "Ẩm thực Singapore / Đông Nam Á",
    recipe: {
      dishName: "Cơm gà Hải Nam (Hainanese Chicken Rice)",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 40,
      summary:
        "Món cơm gà nổi tiếng của Singapore với gà luộc mềm có da, cơm nấu nước luộc gà và mỡ gà thơm mùi gừng tỏi, ăn kèm dưa leo và sốt gừng ớt.",
      ingredients: [
        {
          id: "hcr-1",
          name: "Đùi gà có da luộc",
          amount: 350,
          unit: "g",
          displayQuantity: "350g",
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "đùi gà tươi",
          riskTags: ["high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Ức gà phi lê bỏ da luộc gừng",
            purchaseQuery: "ức gà phi lê không da",
            ratioHint: "Thay 1:1 (350g ức gà bỏ da)",
            cookingTip: "Luộc lửa nhỏ liu riu rồi ngâm nước đá giúp thịt ức gà vẫn mềm mọng dù không có da.",
          },
        },
        {
          id: "hcr-2",
          name: "Gạo trắng nấu mỡ gà & nước luộc gà",
          amount: 220,
          unit: "g",
          displayQuantity: "220g gạo (2 phần cơm)",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "gạo trắng thơm",
          riskTags: ["high_gi_carb", "high_saturated_fat"],
        },
        {
          id: "hcr-3",
          name: "Mỡ gà / Dầu mè phi thơm",
          amount: 20,
          unit: "g",
          displayQuantity: "20g",
          category: "oil_fat",
          role: "Nấu cơm thơm béo",
          purchaseQuery: "dầu mè",
          riskTags: ["high_saturated_fat"],
        },
        {
          id: "hcr-4",
          name: "Nước tương đậm & nước tương nhạt (xì dầu)",
          amount: 25,
          unit: "ml",
          displayQuantity: "25ml",
          category: "seasoning",
          role: "Nước sốt chan gà",
          purchaseQuery: "nước tương",
          riskTags: ["high_sodium"],
        },
        {
          id: "hcr-5",
          name: "Sốt ớt tỏi gừng cay",
          amount: 25,
          unit: "g",
          displayQuantity: "25g",
          category: "seasoning",
          role: "Nước chấm đặc trưng",
          purchaseQuery: "gừng tươi ớt tươi tỏi tươi",
          riskTags: ["spicy_irritant", "acidic_irritant", "high_sodium"],
          isOptional: true,
        },
        {
          id: "hcr-6",
          name: "Dưa leo, gừng tươi, tỏi & lá dứa",
          amount: 160,
          unit: "g",
          displayQuantity: "160g",
          category: "vegetable",
          role: "Rau ăn kèm & tạo hương",
          purchaseQuery: "dưa leo gừng tươi tỏi tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Luộc gà với gừng và hành lá",
          instruction:
            "Đun sôi nước với gừng đập dập và hành lá, hạ lửa nhỏ luộc gà chín tới 25 phút rồi ngâm nước lạnh để da săn và thịt mọng.",
          relatedIngredientIds: ["hcr-1", "hcr-6"],
        },
        {
          stepNumber: 2,
          title: "Nấu cơm thơm với nước luộc gà",
          instruction:
            "Phi thơm tỏi gừng với mỡ gà, đảo sơ gạo rồi cho nước luộc gà cùng lá dứa vào nấu chín tơi.",
          relatedIngredientIds: ["hcr-2", "hcr-3", "hcr-6"],
        },
        {
          stepNumber: 3,
          title: "Chặt gà, rưới nước tương và dọn kèm sốt",
          instruction:
            "Chặt gà xếp lên đĩa dưa leo, rưới nước tương pha dầu mè và dùng nóng với cơm cùng sốt ớt gừng.",
          relatedIngredientIds: ["hcr-1", "hcr-4", "hcr-5", "hcr-6"],
        },
      ],
    },
  },
  {
    aliases: ["laksa", "singapore laksa", "katong laksa", "bun ca ri laksa"],
    tag: "Ẩm thực Singapore / Đông Nam Á",
    recipe: {
      dishName: "Bún cà ri Laksa Singapore (Katong Laksa)",
      itemType: "cooked_dish",
      servings: 2,
      prepTimeMinutes: 20,
      cookTimeMinutes: 30,
      summary:
        "Món bún nước đậm đà đặc trưng Singapore với nước cốt dừa béo, tôm, chả cá, đậu phụ chiên, bún sợi dày và sốt ớt tôm khô (laksa paste).",
      ingredients: [
        {
          id: "lk-1",
          name: "Nước cốt dừa béo",
          amount: 250,
          unit: "ml",
          displayQuantity: "250ml",
          category: "oil_fat",
          role: "Nền nước dùng béo",
          purchaseQuery: "nước cốt dừa",
          riskTags: ["coconut_cream", "high_saturated_fat"],
          aiSuggestedSubstitute: {
            name: "Sữa tươi tách béo không đường pha nhẹ nước dùng rau củ",
            purchaseQuery: "sữa tươi tách béo không đường",
            ratioHint: "Thay 250ml nước cốt dừa bằng 200ml nước dùng + 50ml sữa tách béo",
            cookingTip: "Giảm đáng kể chất béo bão hòa mà nước súp vẫn có độ sánh dịu.",
          },
        },
        {
          id: "lk-2",
          name: "Tôm tươi & sò huyết",
          amount: 180,
          unit: "g",
          displayQuantity: "180g",
          category: "protein",
          role: "Đạm hải sản chính",
          purchaseQuery: "tôm sú tươi",
          riskTags: ["shellfish_seafood", "high_purine", "high_cholesterol"],
        },
        {
          id: "lk-3",
          name: "Chả cá lát & đậu phụ chiên (tau pok)",
          amount: 140,
          unit: "g",
          displayQuantity: "140g",
          category: "protein",
          role: "Topping",
          purchaseQuery: "chả cá đậu hũ chiên",
          riskTags: ["processed_meat", "high_sodium", "deep_fried"],
        },
        {
          id: "lk-4",
          name: "Sốt gia vị Laksa (tôm khô, mắm tôm, ớt, sả, nghệ)",
          amount: 50,
          unit: "g",
          displayQuantity: "50g",
          category: "seasoning",
          role: "Cốt gia vị cay mặn",
          purchaseQuery: "sốt cà ri laksa",
          riskTags: ["spicy_irritant", "high_sodium", "fermented_salty", "shellfish_seafood"],
        },
        {
          id: "lk-5",
          name: "Bún gạo sợi dày (thick bee hoon)",
          amount: 300,
          unit: "g",
          displayQuantity: "300g",
          category: "starch",
          role: "Tinh bột chính",
          purchaseQuery: "bún tươi sợi to",
          riskTags: ["high_gi_carb"],
        },
        {
          id: "lk-6",
          name: "Giá đỗ & rau răm (laksa leaves)",
          amount: 100,
          unit: "g",
          displayQuantity: "100g",
          category: "vegetable",
          role: "Rau ăn kèm",
          purchaseQuery: "giá đỗ rau răm tươi",
          riskTags: [],
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "Xào thơm sốt Laksa và nấu nước cốt dừa",
          instruction:
            "Xào thơm sốt Laksa khoảng 3 phút, thêm nước lọc nấu sôi rồi hạ nhỏ lửa cho nước cốt dừa vào khuấy đều tránh tách béo.",
          relatedIngredientIds: ["lk-1", "lk-4"],
        },
        {
          stepNumber: 2,
          title: "Chín tôm, chả cá và đậu phụ chiên",
          instruction:
            "Cho đậu phụ chiên, chả cá thái lát và tôm tươi vào nồi nước dùng nấu vừa chín tới trong 4–5 phút.",
          relatedIngredientIds: ["lk-2", "lk-3"],
        },
        {
          stepNumber: 3,
          title: "Trụng bún và hoàn thiện tô Laksa",
          instruction:
            "Trụng bún sợi dày và giá đỗ xếp ra tô, chan nước súp Laksa nóng cùng hải sản, rắc rau răm thái nhỏ lên trên.",
          relatedIngredientIds: ["lk-5", "lk-6"],
        },
      ],
    },
  },
];

export const CURATED_DEMO_COUNT = DEMO_RECIPES.length;

function scaleDemoRecipe(
  recipe: RawDishDecomposition,
  targetServings: number
): RawDishDecomposition {
  if (targetServings === recipe.servings) return recipe;
  const factor = targetServings / recipe.servings;
  return {
    ...recipe,
    servings: targetServings,
    ingredients: recipe.ingredients.map((ing) => {
      if (ing.amount === null) return ing;
      const scaledStr = formatScaledQuantity(ing.amount, factor);
      return {
        ...ing,
        amount: Math.round(ing.amount * factor * 10) / 10,
        displayQuantity: ing.unit ? `${scaledStr}${ing.unit}` : scaledStr,
      };
    }),
  };
}

function matchesTokenPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, "i").test(haystack);
}

/**
 * Strictly matches a dish or beverage name against the curated offline library.
 * Returns null if unmatched — NEVER fabricates synthetic meat/seafood ingredients.
 */
export function findDemoDishDecomposition(
  dishName: string,
  servings: number
): { decomposition: RawDishDecomposition; exactMatch: true } | null {
  const normInput = normalizeVietnamese(dishName);
  if (!normInput) return null;

  // 1. Exact alias or dishName match (highest precision)
  for (const entry of DEMO_RECIPES) {
    const normDish = normalizeVietnamese(entry.recipe.dishName);
    if (normInput === normDish || entry.aliases.some((a) => normInput === a)) {
      return {
        decomposition: scaleDemoRecipe(entry.recipe, servings),
        exactMatch: true,
      };
    }
  }

  // 2. Multi-word alias contained on word boundaries inside input (e.g. "thịt kho tàu trứng cút")
  let bestPhraseEntry: DemoRecipeEntry | null = null;
  let bestPhraseLen = 0;
  for (const entry of DEMO_RECIPES) {
    for (const alias of entry.aliases) {
      const aliasTokens = alias.split(" ").filter(Boolean);
      if (
        aliasTokens.length >= 2 &&
        matchesTokenPhrase(normInput, alias) &&
        alias.length > bestPhraseLen
      ) {
        bestPhraseEntry = entry;
        bestPhraseLen = alias.length;
      }
    }
  }
  if (bestPhraseEntry) {
    return {
      decomposition: scaleDemoRecipe(bestPhraseEntry.recipe, servings),
      exactMatch: true,
    };
  }

  // 3. High-confidence token overlap (requires >= 2 matching tokens AND >= 60% coverage of input)
  const inputTokens = Array.from(
    new Set(normInput.split(" ").filter((t) => t.length >= 2))
  );
  if (inputTokens.length >= 2) {
    let bestEntry: DemoRecipeEntry | null = null;
    let bestScore = 0;

    for (const entry of DEMO_RECIPES) {
      const candidateTokens = new Set(
        normalizeVietnamese(
          `${entry.recipe.dishName} ${entry.aliases.join(" ")}`
        )
          .split(" ")
          .filter((t) => t.length >= 2)
      );
      let overlap = 0;
      for (const tok of inputTokens) {
        if (candidateTokens.has(tok)) overlap += 1;
      }
      const coverage = overlap / inputTokens.length;
      if (overlap >= 2 && coverage >= 0.6 && overlap > bestScore) {
        bestScore = overlap;
        bestEntry = entry;
      }
    }

    if (bestEntry) {
      return {
        decomposition: scaleDemoRecipe(bestEntry.recipe, servings),
        exactMatch: true,
      };
    }
  }

  return null;
}

const PACKAGED_PRODUCT_CUES = [
  "redbull",
  "red bull",
  "sting",
  "monster",
  "coca",
  "coke",
  "pepsi",
  "sprite",
  "fanta",
  "7up",
  "number 1",
  "warrior",
  "revive",
  "aquarius",
  "c2",
  "o long tea",
  "tra xanh khong do",
  "dr thanh",
  "nuoc ngot",
  "nuoc tang luc",
  "soda",
  "energy drink",
  "oreo",
  "snack",
  "bim bim",
  "banh quy",
  "keo",
  "socola",
  "chocolate",
  "mi goi",
  "hao hao",
  "omachi",
  "indomie",
  "sua hop",
  "milo",
  "ovaltine",
  "yakult",
  "xuc xich",
  "do hop",
];

/**
 * Heuristic to suggest the Label Scanner (/scanner) when an unmatched query
 * looks like a branded beverage or packaged grocery item.
 */
export function detectLikelyPackagedProduct(query: string): boolean {
  const norm = normalizeVietnamese(query);
  return PACKAGED_PRODUCT_CUES.some((cue) => matchesTokenPhrase(norm, cue));
}

/**
 * Returns up to `limit` curated dish/drink names relevant to an unmatched query.
 */
export function getDemoSuggestions(query: string, limit = 6): string[] {
  const inputTokens = new Set(
    normalizeVietnamese(query)
      .split(" ")
      .filter((t) => t.length >= 2)
  );

  const scored = DEMO_RECIPES.map((entry, idx) => {
    const tokens = new Set(
      normalizeVietnamese(`${entry.recipe.dishName} ${entry.aliases.join(" ")}`).split(" ")
    );
    let overlap = 0;
    for (const tok of inputTokens) {
      if (tokens.has(tok)) overlap += 1;
    }
    return { name: entry.recipe.dishName, overlap, idx };
  });

  scored.sort((a, b) => (b.overlap !== a.overlap ? b.overlap - a.overlap : a.idx - b.idx));
  return scored.slice(0, limit).map((s) => s.name);
}
