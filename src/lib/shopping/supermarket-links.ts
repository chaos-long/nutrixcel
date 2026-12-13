import {
  MARKET_AISLE_LABELS,
  MARKET_AISLE_ORDER,
  type ExcludedBlockedItem,
  type SafeShoppingItem,
} from "./shopping-builder";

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

/**
 * Only empirically live-verified Vietnamese shopping search endpoints (HTTP 200,
 * real Vietnamese product search results, zero login walls, zero 404s).
 */
export const STORE_PROVIDERS: StoreProviderMeta[] = [
  {
    id: "google_shopping",
    label: "Google Shopping",
    shortLabel: "Google",
    description: "So giá mọi siêu thị VN cùng lúc",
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

/**
 * Formats a clean Vietnamese family grocery list grouped by market aisle
 * for 1-tap sharing over Zalo / Messenger / SMS.
 */
export function formatZaloMarketChecklist(params: {
  title: string;
  items: SafeShoppingItem[];
  ownedItemIds: ReadonlySet<string>;
  excludedBlocked: ExcludedBlockedItem[];
  protectionSummary?: string;
}): string {
  const toBuy = params.items.filter((i) => !params.ownedItemIds.has(i.id));
  if (toBuy.length === 0) return "";

  const lines: string[] = [];
  lines.push(`DANH SÁCH ĐI CHỢ — ${params.title.toUpperCase()}`);
  if (params.protectionSummary) {
    lines.push(`Lọc an toàn cho: ${params.protectionSummary}`);
  }
  lines.push("");

  for (const aisle of MARKET_AISLE_ORDER) {
    const aisleItems = toBuy.filter((i) => i.aisle === aisle);
    if (aisleItems.length === 0) continue;
    lines.push(`[${MARKET_AISLE_LABELS[aisle]}]`);
    for (const item of aisleItems) {
      const qty =
        item.quantityText && item.quantityText.length <= 30
          ? ` (${item.quantityText})`
          : "";
      const swapTag =
        item.status === "substitute" && item.replacedOriginalName
          ? ` [thay cho ${item.replacedOriginalName}]`
          : "";
      lines.push(`- ${item.purchaseQuery}${qty}${swapTag}`);
    }
    lines.push("");
  }

  if (params.excludedBlocked.length > 0) {
    const blockedNames = Array.from(
      new Set(params.excludedBlocked.map((b) => b.name))
    );
    lines.push(
      `KHÔNG MUA (đã chặn theo bệnh nền/thuốc): ${blockedNames.join(", ")}`
    );
  }

  return lines.join("\n").trim();
}
