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
];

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

/**
 * Matches a dish name against the offline demo library,
 * or synthesizes a reasonable Vietnamese home-cooked template for unknown dishes when no AI key is configured.
 */
export function findDemoDishDecomposition(
  dishName: string,
  servings: number
): { decomposition: RawDishDecomposition; exactMatch: boolean } {
  const normInput = normalizeVietnamese(dishName);

  // 1. Exact or substring alias match
  for (const entry of DEMO_RECIPES) {
    for (const alias of entry.aliases) {
      if (
        normInput === alias ||
        normInput.includes(alias) ||
        alias.includes(normInput)
      ) {
        return {
          decomposition: scaleDemoRecipe(entry.recipe, servings),
          exactMatch: true,
        };
      }
    }
  }

  // 2. Token overlap score
  const inputTokens = new Set(
    normInput.split(" ").filter((t) => t.length >= 2)
  );
  let bestEntry: DemoRecipeEntry | null = null;
  let bestScore = 0;

  for (const entry of DEMO_RECIPES) {
    const candidateTokens = new Set(
      normalizeVietnamese(
        `${entry.recipe.dishName} ${entry.aliases.join(" ")}`
      ).split(" ")
    );
    let overlap = 0;
    for (const tok of inputTokens) {
      if (candidateTokens.has(tok)) overlap += 1;
    }
    if (overlap >= 2 && overlap > bestScore) {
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

  // 3. Fallback template for custom dishes when running without an AI key
  const factor = servings / 2;
  const isSpicyOrFried =
    normInput.includes("chien") ||
    normInput.includes("ran") ||
    normInput.includes("cay") ||
    normInput.includes("sa te");
  const isSeafood =
    normInput.includes("tom") ||
    normInput.includes("muc") ||
    normInput.includes("hai san") ||
    normInput.includes("cua");
  const isSweet =
    normInput.includes("che") ||
    normInput.includes("banh") ||
    normInput.includes("ngot") ||
    normInput.includes("kho");

  const fallbackIngredients: RawDishDecomposition["ingredients"] = [
    isSeafood
      ? {
          id: "fb-1",
          name: "Tôm tươi & hải sản tổng hợp",
          amount: Math.round(250 * factor),
          unit: "g",
          displayQuantity: `${Math.round(250 * factor)}g`,
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "tôm tươi làm sạch",
          riskTags: ["shellfish_seafood", "high_purine", "high_cholesterol"],
        }
      : {
          id: "fb-1",
          name: "Thịt heo / thịt chính theo món",
          amount: Math.round(300 * factor),
          unit: "g",
          displayQuantity: `${Math.round(300 * factor)}g`,
          category: "protein",
          role: "Nguyên liệu chính",
          purchaseQuery: "thịt nạc heo tươi",
          riskTags: ["red_meat"],
        },
    {
      id: "fb-2",
      name: "Rau xanh theo mùa (cải thìa / bông cải)",
      amount: Math.round(200 * factor),
      unit: "g",
      displayQuantity: `${Math.round(200 * factor)}g`,
      category: "vegetable",
      role: "Rau ăn kèm",
      purchaseQuery: "cải thìa tươi",
      riskTags: [],
    },
    {
      id: "fb-3",
      name: "Nước mắm & hạt nêm",
      amount: Math.round(20 * factor),
      unit: "ml",
      displayQuantity: `${Math.round(20 * factor)}ml`,
      category: "seasoning",
      role: "Gia vị mặn",
      purchaseQuery: "nước mắm",
      riskTags: ["high_sodium"],
    },
    {
      id: "fb-4",
      name: "Hành tím & tỏi tươi",
      amount: Math.round(25 * factor),
      unit: "g",
      displayQuantity: `${Math.round(25 * factor)}g`,
      category: "vegetable",
      role: "Tạo hương thơm",
      purchaseQuery: "hành tím tỏi tươi",
      riskTags: [],
    },
  ];

  if (isSweet) {
    fallbackIngredients.push({
      id: "fb-5",
      name: "Đường cát trắng",
      amount: Math.round(20 * factor),
      unit: "g",
      displayQuantity: `${Math.round(20 * factor)}g`,
      category: "seasoning",
      role: "Tạo ngọt",
      purchaseQuery: "đường cát trắng",
      riskTags: ["high_sugar"],
    });
  }

  if (isSpicyOrFried) {
    fallbackIngredients.push({
      id: "fb-6",
      name: "Dầu ăn chiên rán & ớt tươi",
      amount: Math.round(60 * factor),
      unit: "ml",
      displayQuantity: `${Math.round(60 * factor)}ml + 1 quả ớt`,
      category: "oil_fat",
      role: "Chiên / tạo cay",
      purchaseQuery: "dầu ăn thực vật",
      riskTags: ["deep_fried", "spicy_irritant"],
    });
  }

  return {
    exactMatch: false,
    decomposition: {
      dishName: dishName.trim(),
      servings,
      prepTimeMinutes: 15,
      cookTimeMinutes: 25,
      summary: `Bản tách nguyên liệu mô phỏng offline cho "${dishName.trim()}". Để tách chính xác 100% mọi món ăn bất kỳ, hãy thêm GEMINI_API_KEY (miễn phí) trong .env.local hoặc mục Cài đặt AI.`,
      ingredients: fallbackIngredients,
      steps: [
        {
          stepNumber: 1,
          title: "Sơ chế nguyên liệu sạch",
          instruction:
            "Rửa sạch nguyên liệu chính và rau xanh, cắt miếng vừa ăn và để ráo nước.",
          relatedIngredientIds: ["fb-1", "fb-2", "fb-4"],
        },
        {
          stepNumber: 2,
          title: "Ướp và chế biến chính",
          instruction:
            "Phi thơm hành tỏi, chế biến nguyên liệu chính cùng gia vị nêm theo phương pháp hấp, luộc, kho nhạt hoặc áp chảo ít dầu.",
          relatedIngredientIds: fallbackIngredients.map((i) => i.id),
        },
        {
          stepNumber: 3,
          title: "Hoàn thiện cùng rau xanh",
          instruction:
            "Kết hợp rau xanh chín tới để bổ sung chất xơ và dùng nóng.",
          relatedIngredientIds: ["fb-2"],
        },
      ],
    },
  };
}
