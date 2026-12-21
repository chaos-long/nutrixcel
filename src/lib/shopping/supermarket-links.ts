import type { SafeShoppingItem } from "./shopping-builder";

export type StoreProviderId =
  | "google_shopping"
  | "farmersmarket"
  | "organica"
  | "tiki"
  | "market";

export interface StoreProviderMeta {
  id: StoreProviderId;
  label: string;
  shortLabel: string;
  description: string;
  isOnline: boolean;
}

// Search only. Product availability and prices are controlled by each store.
export const STORE_PROVIDERS: StoreProviderMeta[] = [
  {
    id: "google_shopping",
    label: "Google Shopping",
    shortLabel: "Google",
    description: "Tìm kiếm và so sánh giá",
    isOnline: true,
  },
  {
    id: "farmersmarket",
    label: "Farmers Market",
    shortLabel: "Farmers",
    description: "Thực phẩm tươi sống",
    isOnline: true,
  },
  {
    id: "organica",
    label: "Organica",
    shortLabel: "Organica",
    description: "Thực phẩm sạch & hữu cơ",
    isOnline: true,
  },
  {
    id: "tiki",
    label: "Tiki",
    shortLabel: "Tiki",
    description: "Giao nhanh, không cần đăng nhập",
    isOnline: true,
  },
  {
    id: "market",
    label: "Chợ sáng",
    shortLabel: "Chợ sáng",
    description: "Chia sẵn theo 3 quầy chợ dân sinh",
    isOnline: false,
  },
];

export interface SupermarketLinkSet {
  googleShopping: string;
  farmersMarket: string;
  organica: string;
  tiki: string;
}

export function buildSupermarketLinks(purchaseQuery: string): SupermarketLinkSet {
  const trimmed = purchaseQuery.trim();
  const encoded = encodeURIComponent(trimmed);
  const encodedPlus = encodeURIComponent(trimmed).replace(/%20/g, "+");

  return {
    googleShopping: `https://www.google.com/search?hl=vi&gl=vn&q=${encodedPlus}&udm=28`,
    farmersMarket: `https://farmersmarket.vn/search?type=product&q=${encoded}`,
    organica: `https://organica.vn/search?type=product&q=${encoded}`,
    tiki: `https://tiki.vn/search?q=${encoded}`,
  };
}

export function getDirectBuyUrl(
  storeId: Exclude<StoreProviderId, "market">,
  purchaseQuery: string
): string {
  const links = buildSupermarketLinks(purchaseQuery);
  switch (storeId) {
    case "google_shopping":
      return links.googleShopping;
    case "farmersmarket":
      return links.farmersMarket;
    case "organica":
      return links.organica;
    case "tiki":
      return links.tiki;
  }
}

export interface ShareableShoppingItem {
  name: string;
  quantity: string;
}

// A substitute's quantityText can be a recipe, a warning, or a replacement
// instruction. Accept grocery measures only, never the rest of that text.
const groceryMeasure = /^(?:vừa đủ|\d+(?:[.,/]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(?:kg|gam|g|mg|ml|lít|l|quả|trái|củ|tép|nhánh|bó|cây|lá|lát|miếng|con|cái|viên|bìa|hộp|gói|chai|lon|túi|chén|bát|cốc|ly|(?:thìa|muỗng)(?: canh| cà phê)?)?)(?=$|[\s(])/iu;

function groceryQuantity(text: string) {
  return text.split("+")
    .map((part) => part.trim().match(groceryMeasure)?.[0].trim())
    .filter(Boolean)
    .join(" + ");
}

export function buildShareableShoppingList(
  items: readonly SafeShoppingItem[],
  ownedItemIds: ReadonlySet<string> = new Set()
): ShareableShoppingItem[] {
  const result: ShareableShoppingItem[] = [];
  for (const item of items) {
    if (ownedItemIds.has(item.id)) continue;
    // Use the same product label as the shopping panel. Descriptive ingredient
    // names and substitution hints may mention foods the buyer must not see.
    const name = (item.purchaseQuery.trim() || item.name.trim())
      .split(/[\r\n(\[|:;]|\s+[-–—]\s+|\s+(?:thay cho|thay thế|cho người|dành cho)\s+/iu, 1)[0]
      .trim();
    if (name) result.push({ name, quantity: groceryQuantity(item.quantityText) });
  }
  return result;
}

export function formatShoppingListText(items: readonly ShareableShoppingItem[]) {
  return items.map(({ name, quantity }) => quantity ? `${name} — ${quantity}` : name).join("\n");
}

export function formatGroceryChecklist(params: {
  items: readonly SafeShoppingItem[];
  ownedItemIds?: ReadonlySet<string>;
}): string {
  return formatShoppingListText(buildShareableShoppingList(params.items, params.ownedItemIds));
}

export { formatGroceryChecklist as formatZaloMarketChecklist };
