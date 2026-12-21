import type { ShareableShoppingItem } from "./supermarket-links";

export function downloadShoppingCardPng(items: readonly ShareableShoppingItem[]): boolean {
  if (typeof document === "undefined" || items.length === 0) return false;

  const width = 720;
  const rowHeight = 60;
  const height = 48 + items.length * rowHeight;
  const scale = Math.min(2, 8192 / height);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.scale(scale, scale);
  ctx.fillStyle = "#f7f6f2";
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "middle";

  items.forEach(({ name, quantity }, index) => {
    const y = 24 + (index + 0.5) * rowHeight;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#2444b8";
    ctx.strokeRect(28, y - 9, 18, 18);

    ctx.textAlign = "right";
    ctx.fillStyle = "#2444b8";
    ctx.font = "600 18px 'Be Vietnam Pro', system-ui, sans-serif";
    const quantityWidth = Math.min(270, ctx.measureText(quantity).width);
    if (quantity) ctx.fillText(quantity, width - 28, y, 270);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1b2230";
    ctx.font = "600 20px 'Be Vietnam Pro', system-ui, sans-serif";
    ctx.fillText(name, 64, y, width - 112 - quantityWidth);

    if (index < items.length - 1) {
      ctx.fillStyle = "#cecfca";
      ctx.fillRect(28, y + rowHeight / 2, width - 56, 1);
    }
  });

  const link = document.createElement("a");
  link.download = "danh-sach-di-cho.png";
  link.href = canvas.toDataURL("image/png");
  if (!link.href.startsWith("data:image/png")) return false;
  link.click();
  return true;
}
