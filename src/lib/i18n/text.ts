import { MEDICAL_TEXT } from "./medical-text";
import { RECIPE_TEXT } from "./recipe-text";
import { SCANNER_TEXT } from "./scanner-text";

export type Locale = "vi" | "en";

/**
 * Base domain text map keyed by canonical Vietnamese strings, merged with
 * MEDICAL_TEXT, RECIPE_TEXT, and SCANNER_TEXT exported by the domain maps.
 */
const COMMON_DOMAIN_TEXT: Record<string, string> = {
  "Công thức mẫu": "Sample recipe",
  "AI không khả dụng · Công thức mẫu": "AI unavailable · Sample recipe",
  "Tách từ tên món trên thiết bị": "Parsed from dish name on device",
  "Tự nhập": "Manual entry",
  "Đã chỉnh sửa trên thiết bị": "Edited on device",
  "Chưa định lượng": "Unmeasured",
  "Món kho": "Braised dishes",
  "Món nước": "Soups & noodle soups",
  "Món canh": "Soups",
  "Món khác": "Other dishes",
  "Món gỏi": "Salads",
  "Món chiên": "Fried dishes",
  "Ăn lành mạnh": "Light & healthy",
  "Bữa sáng": "Breakfast",
  "Bữa trưa": "Lunch",
  "Bữa tối": "Dinner",
  "Bữa phụ": "Snack",
  "Natri": "Sodium",
  "Đường": "Sugar",
  "Đường tự do": "Added sugar",
  "Kali": "Potassium",
  "Purin": "Purine",
  "Mỡ bão hòa": "Sat. fat",
  "Calo": "Calories",
  "Năng lượng": "Energy",
  "Mẫu": "Sample",
  "Hồ sơ mẫu": "Sample profile",
  "Tăng huyết áp": "Hypertension",
  "Cao huyết áp": "Hypertension",
  "Đái tháo đường": "Diabetes",
  "Dị ứng thực phẩm": "Food allergy",
  "Quầy thịt, cá & trứng": "Meat, fish & eggs",
  "Quầy rau củ & trái cây": "Produce",
  "Quầy gia vị & đồ khô": "Pantry & seasonings",
  "Chợ sáng": "Morning market",
  "Chia sẵn theo 3 quầy chợ dân sinh": "Grouped into 3 local market aisles",
  "Nêu trong tên món": "Mentioned in dish name",
  "Ức gà": "Chicken breast",
  "Đùi gà": "Chicken thigh",
  "Gà": "Chicken",
  "Bò bằm": "Ground beef",
  "Bò": "Beef",
  "Thịt heo": "Pork",
  "Thịt ba chỉ": "Pork belly",
  "Thịt vịt": "Duck",
  "Cá hồi": "Salmon",
  "Cá lóc": "Snakehead fish",
  "Cá thu": "Mackerel",
  "Cá ngừ": "Tuna",
  "Cá chép": "Carp",
  "Cá basa": "Basa fish",
  "Cá": "Fish",
  "Tôm": "Shrimp",
  "Mực": "Squid",
  "Cua": "Crab",
  "Trứng gà": "Chicken egg",
  "Trứng vịt": "Duck egg",
  "Trứng": "Egg",
  "Đậu hũ": "Tofu",
  "Đậu nành": "Soybean",
  "Đậu xanh": "Mung bean",
  "Đậu đỏ": "Red bean",
  "Đậu phộng": "Peanut",
  "Bông cải xanh": "Broccoli",
  "Bông cải trắng": "Cauliflower",
  "Rau muống": "Water spinach",
  "Rau cải": "Mustard greens",
  "Cải bó xôi": "Spinach",
  "Cải thảo": "Napa cabbage",
  "Cà chua": "Tomato",
  "Cà tím": "Eggplant",
  "Cà pháo": "Thai eggplant",
  "Cà rốt": "Carrot",
  "Bí đỏ": "Pumpkin",
  "Bí đao": "Winter melon",
  "Dưa leo": "Cucumber",
  "Bắp cải": "Cabbage",
  "Nấm đùi gà": "King oyster mushroom",
  "Nấm hương": "Shiitake mushroom",
  "Nấm rơm": "Straw mushroom",
  "Nấm kim châm": "Enoki mushroom",
  "Nấm bào ngư": "Oyster mushroom",
  "Nấm": "Mushroom",
  "Giá đỗ": "Bean sprouts",
  "Cơm": "Rice",
  "Gạo lứt": "Brown rice",
  "Gạo": "Rice",
  "Mì Ý": "Spaghetti",
  "Mì": "Noodles",
  "Bún": "Rice vermicelli",
  "Miến": "Glass noodles",
  "Bánh mì": "Bread",
  "Bánh bò": "Steamed rice cake",
  "Bánh gạo": "Rice cake",
  "Khoai lang": "Sweet potato",
  "Khoai tây": "Potato",
  "Bắp": "Corn",
  "Chanh": "Lime",
  "Xoài": "Mango",
  "Dứa": "Pineapple",
  "Chuối": "Banana",
  "Bưởi": "Pomelo",
  "Dừa": "Coconut",
  "Sả": "Lemongrass",
  "Ớt": "Chili",
  "Tỏi": "Garlic",
  "Gừng": "Ginger",
  "Nghệ": "Turmeric",
  "Hành tây": "Onion",
  "Hành lá": "Scallion",
  "Hành tím": "Shallot",
  "Nước mắm": "Fish sauce",
  "Mắm tôm": "Shrimp paste",
  "Mắm ruốc": "Fermented shrimp paste",
  "Nước tương": "Soy sauce",
  "Muối": "Salt",
  "Tiêu": "Black pepper",
  "Mật ong": "Honey",
  "Dầu ô liu": "Olive oil",
  "Bơ đậu phộng": "Peanut butter",
  "Bơ lạt": "Unsalted butter",
  "Quả bơ": "Avocado",
  "Bơ": "Butter / Avocado",
  "Sữa dừa": "Coconut milk",
  "Sữa đậu nành": "Soy milk",
  "Sữa hạt": "Nut milk",
  "Sữa hạnh nhân": "Almond milk",
  "Sữa yến mạch": "Oat milk",
  "Sữa gạo": "Rice milk",
  "Nước dừa": "Coconut water",
  "Sữa bò": "Cow's milk",
  "Sữa": "Milk",
  "Sữa chua": "Yogurt",
  "Phô mai": "Cheese",
  "Cà phê": "Coffee",
};

const ALL_DOMAIN_TEXT: Record<string, string> = {
  ...COMMON_DOMAIN_TEXT,
  ...SCANNER_TEXT,
  ...RECIPE_TEXT,
  ...MEDICAL_TEXT,
};

export { MEDICAL_TEXT, RECIPE_TEXT, SCANNER_TEXT };

export function translateDomainText(text: string, locale: Locale): string {
  if (locale === "vi" || !text) return text;
  const direct = ALL_DOMAIN_TEXT[text];
  if (direct) return direct;
  const trimmed = text.trim();
  if (trimmed !== text && ALL_DOMAIN_TEXT[trimmed]) {
    return ALL_DOMAIN_TEXT[trimmed];
  }
  return text;
}

export function getBilingualText(
  viText: string,
  enText: string | undefined,
  locale: Locale
): string {
  if (locale === "en" && enText && enText.trim()) return enText;
  return translateDomainText(viText, locale);
}
