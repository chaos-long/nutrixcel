import { normalizeVietnamese } from "@/lib/utils";
import {
  MARKET_AISLE_LABELS,
  MARKET_AISLE_ORDER,
  type SafeShoppingItem,
} from "./shopping-builder";

/**
 * Renders a clean Modern Minimalist PNG grocery list grouped by Vietnamese market aisle.
 */
export function downloadShoppingCardPng(params: {
  dishName: string;
  subtitle: string;
  protectionLabels: string[];
  items: SafeShoppingItem[];
  ownedItemIds: ReadonlySet<string>;
  blockedCount: number;
}): boolean {
  if (typeof document === "undefined") return false;

  const toBuy = params.items.filter((i) => !params.ownedItemIds.has(i.id));
  if (toBuy.length === 0) return false;

  const grouped = MARKET_AISLE_ORDER.map((aisle) => ({
    aisle,
    label: MARKET_AISLE_LABELS[aisle],
    items: toBuy.filter((i) => i.aisle === aisle),
  })).filter((g) => g.items.length > 0);

  const width = 720;
  const headerHeight = 165;
  const groupHeaderH = 38;
  const rowH = 50;
  const footerH = 74;
  const bodyH =
    grouped.reduce((sum, g) => sum + groupHeaderH + g.items.length * rowH + 14, 0) +
    20;
  const height = headerHeight + bodyH + footerH;
  const scale = 2;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.scale(scale, scale);

  // Crisp pure white background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Clean charcoal masthead
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, width, headerHeight);

  ctx.fillStyle = "#9CA3AF";
  ctx.font = "600 13px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("NUTRIXCEL · DANH SÁCH ĐI CHỢ AN TOÀN", 36, 42);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 28px 'Be Vietnam Pro', system-ui, sans-serif";
  const title =
    params.dishName.length > 36
      ? `${params.dishName.slice(0, 35)}…`
      : params.dishName;
  ctx.fillText(title, 36, 86);

  ctx.fillStyle = "#D1D5DB";
  ctx.font = "500 14px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(params.subtitle, 36, 114);

  const protection =
    params.protectionLabels.length > 0
      ? `Hồ sơ bảo vệ: ${params.protectionLabels.join(" · ")}`
      : "Danh sách nguyên liệu chuẩn";
  ctx.fillStyle = "#34D399";
  ctx.font = "500 13px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(
    protection.length > 78 ? `${protection.slice(0, 77)}…` : protection,
    36,
    142
  );

  let cursorY = headerHeight + 28;
  for (const group of grouped) {
    ctx.fillStyle = "#6B7280";
    ctx.font = "700 12px 'Be Vietnam Pro', system-ui, sans-serif";
    ctx.fillText(group.label.toUpperCase(), 36, cursorY);

    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(36, cursorY + 10);
    ctx.lineTo(width - 36, cursorY + 10);
    ctx.stroke();

    cursorY += groupHeaderH;

    for (const item of group.items) {
      ctx.strokeStyle = item.status === "substitute" ? "#16A34A" : "#9CA3AF";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(36, cursorY - 14, 16, 16, 4);
      ctx.stroke();

      ctx.fillStyle = "#111827";
      ctx.font = "600 17px 'Be Vietnam Pro', system-ui, sans-serif";
      const text =
        item.purchaseQuery.length > 36
          ? `${item.purchaseQuery.slice(0, 35)}…`
          : item.purchaseQuery;
      ctx.fillText(text, 64, cursorY);

      if (item.quantityText) {
        ctx.fillStyle = "#6B7280";
        ctx.font = "500 14px 'Be Vietnam Pro', system-ui, sans-serif";
        const qty =
          item.quantityText.length > 26
            ? `${item.quantityText.slice(0, 25)}…`
            : item.quantityText;
        const m = ctx.measureText(qty);
        ctx.fillText(qty, width - 36 - m.width, cursorY);
      }

      if (item.status === "substitute" && item.replacedOriginalName) {
        ctx.fillStyle = "#15803D";
        ctx.font = "500 11px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillText(
          `Thay cho: ${item.replacedOriginalName}`,
          64,
          cursorY + 17
        );
      }

      cursorY += rowH;
    }

    cursorY += 12;
  }

  ctx.strokeStyle = "#E5E7EB";
  ctx.beginPath();
  ctx.moveTo(36, height - footerH + 8);
  ctx.lineTo(width - 36, height - footerH + 8);
  ctx.stroke();

  ctx.fillStyle = params.blockedCount > 0 ? "#DC2626" : "#15803D";
  ctx.font = "600 13px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText(
    params.blockedCount > 0
      ? `Đã tự động loại bỏ ${params.blockedCount} nguyên liệu không an toàn khỏi danh sách này.`
      : "Tất cả nguyên liệu đều phù hợp với hồ sơ đã chọn.",
    36,
    height - footerH + 36
  );

  ctx.fillStyle = "#9CA3AF";
  ctx.font = "400 12px 'Be Vietnam Pro', system-ui, sans-serif";
  ctx.fillText("nutrixcel.io.vn · Lưu ảnh gửi Zalo cho người đi chợ hộ", 36, height - footerH + 56);

  const link = document.createElement("a");
  const slug =
    normalizeVietnamese(params.dishName).replace(/\s+/g, "-").slice(0, 36) ||
    "di-cho";
  link.download = `nutrixcel-${slug}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
