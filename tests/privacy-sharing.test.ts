import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadShoppingCardPng } from "@/lib/shopping/export-card-png";
import { formatGrabShoppingAgentText, type SafeShoppingItem } from "@/lib/shopping/shopping-builder";
import {
  buildShareableShoppingList,
  formatShoppingListText,
  formatZaloMarketChecklist,
} from "@/lib/shopping/supermarket-links";

const item: SafeShoppingItem = {
  id: "synthetic-id",
  sourceIngredientId: "synthetic-source",
  category: "protein",
  aisle: "protein_fresh",
  name: "Ức gà thay cho nội tạng",
  purchaseQuery: "Ức gà",
  quantityText: "200 g",
  status: "substitute",
  replacedOriginalName: "Nội tạng",
  fromDishes: ["Món ăn riêng của người thử"],
  cautionNote: "Không dùng khi bị dị ứng, đang dùng thuốc hoặc mắc gout",
};
const items: readonly SafeShoppingItem[] = [
  item,
  { ...item, id: "two", status: "caution", purchaseQuery: "Gừng tươi", quantityText: "1 nhánh (20g)" },
  { ...item, id: "three", purchaseQuery: "Hành tím", quantityText: "Thay cho muối vì tăng huyết áp" },
  { ...item, id: "owned", purchaseQuery: "Đã có sẵn" },
];
const ownedItemIds = new Set(["owned"]);
const expected = [
  { name: "Ức gà", quantity: "200 g" },
  { name: "Gừng tươi", quantity: "1 nhánh" },
  { name: "Hành tím", quantity: "" },
];

afterEach(() => vi.unstubAllGlobals());

describe("minimal grocery sharing", () => {
  it("projects only needed product labels and measures, without exclusions, health data or dish metadata", () => {
    const preview = buildShareableShoppingList(items, ownedItemIds);
    expect(preview).toEqual(expected);
    const text = formatZaloMarketChecklist({ items, ownedItemIds });
    expect(text).toBe("Ức gà — 200 g\nGừng tươi — 1 nhánh\nHành tím");
    expect(text).toBe(formatShoppingListText(preview));
    expect(formatGrabShoppingAgentText({ items, ownedItemIds })).toBe(text);
    expect(items[0]).toHaveProperty("cautionNote");
  });

  it("keeps real units and removes annotations and free-form replacement instructions", () => {
    expect(buildShareableShoppingList([
      { ...item, purchaseQuery: "Cà rốt [thay cho khoai tây]", quantityText: "1/2 củ + 100g (cho người dị ứng)" },
      { ...item, purchaseQuery: "Bí xanh\nĐang dùng thuốc", quantityText: "Thay thế 1:1 lượng đạm an toàn" },
      { ...item, purchaseQuery: "Gừng (hồ sơ thử)", quantityText: "1,5 thìa cà phê — theo chỉ định" },
      { ...item, purchaseQuery: "Đậu hũ — thay cho thịt", quantityText: "80–100g/bữa" },
      { ...item, purchaseQuery: "Hành", quantityText: "vừa đủ" },
    ])).toEqual([
      { name: "Cà rốt", quantity: "1/2 củ + 100g" },
      { name: "Bí xanh", quantity: "" },
      { name: "Gừng", quantity: "1,5 thìa cà phê" },
      { name: "Đậu hũ", quantity: "" },
      { name: "Hành", quantity: "vừa đủ" },
    ]);
  });

  it("produces nothing to copy or download once all items are owned", () => {
    const ownedItemIds = new Set(items.map(({ id }) => id));
    expect(buildShareableShoppingList(items, ownedItemIds)).toEqual([]);
    expect(formatZaloMarketChecklist({ items, ownedItemIds })).toBe("");
    expect(downloadShoppingCardPng([])).toBe(false);
  });

  it("draws the same fields as the preview and uses a generic filename", () => {
    const labels: string[] = [];
    const drawing = {
      scale: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(),
      measureText: () => ({ width: 40 }),
      fillText: (value: string) => { labels.push(value); },
    };
    const anchor = { href: "", download: "", click: vi.fn() };
    const canvas = { getContext: () => drawing, toDataURL: () => "data:image/png;base64,TEST" };
    vi.stubGlobal("document", { createElement: (tag: string) => tag === "canvas" ? canvas : anchor });
    const preview = buildShareableShoppingList(items, ownedItemIds);
    expect(downloadShoppingCardPng(preview)).toBe(true);
    expect(labels.sort()).toEqual(expected.flatMap(({ name, quantity }) => [name, quantity]).filter(Boolean).sort());
    expect(anchor.download).toBe("danh-sach-di-cho.png");
    expect(anchor.click).toHaveBeenCalledOnce();
  });
});
