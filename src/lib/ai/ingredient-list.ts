import type { RawIngredient } from "@/lib/medical/types";

type IngredientInput = Pick<RawIngredient, "name" | "amount" | "unit">;
type ParsedList = { rows: IngredientInput[] } | { error: string };

const measure = String.raw`(\d+(?:[.,]\d+|\/\d+)?)\s*(kg|mg|gam|gram|gr|g|ml|lít|l|quả|trái|củ|cây|tép|bó|gói|(?:thìa|muỗng) (?:canh|cà phê))`;
const leading = new RegExp(`^${measure}\\s+(.+)$`, "iu");
const trailing = new RegExp(`^(.+?)[\\s:]+${measure}$`, "iu");

function parseRow(text: string): IngredientInput | null {
  const row = text.trim().replace(/^[•*-]\s+/, "").trim();
  // Do not infer a measure from a free-form cooking instruction.
  const prefix = row.match(leading);
  const suffix = prefix ? null : row.match(trailing);
  const name = (prefix ? prefix[3] : suffix ? suffix[1] : row).trim();
  if (!/\p{L}/u.test(name) || name.length > 120) return null;
  if (!prefix && !suffix) return { name, amount: null, unit: "g" };
  const raw = prefix ? prefix[1] : suffix![2];
  const unit = (prefix ? prefix[2] : suffix![3]).toLowerCase();
  const [a, b = "1"] = raw.replace(",", ".").split("/");
  const amount = Number(a) / Number(b);
  if (!Number.isFinite(amount) || amount < 0.001 || amount > 100000) return null;
  return { name, amount, unit: unit === "gam" ? "g" : unit };
}

/** Local draft only. Keep decimal commas and parenthesized labels together. */
export function parseIngredientList(text: string, capacity = 100): ParsedList {
  if (text.length > 16000) return { error: "Danh sách quá dài. Hãy dán tối đa 16.000 ký tự mỗi lần." };
  const parts: string[] = [];
  const input = text.normalize("NFC");
  let start = 0;
  let depth = 0;
  for (let i = 0; i <= input.length; i++) {
    const c = input[i];
    if (c === "(") depth++;
    if (c === ")") depth = Math.max(0, depth - 1);
    const decimal = c === "," && /\d/.test(input[i - 1]) && /\d/.test(input[i + 1]);
    if (!c || c === "\n" || (!depth && (c === ";" || (c === "," && !decimal)))) {
      const part = input.slice(start, i).trim();
      if (part) parts.push(part);
      start = i + 1;
      depth = 0;
    }
  }
  if (!parts.length) return { error: "Hãy nhập ít nhất một nguyên liệu." };
  if (parts.length > capacity) return { error: "Một món có tối đa 100 nguyên liệu. Hãy rút gọn danh sách." };
  const rows: IngredientInput[] = [];
  for (const part of parts) {
    const row = part.length <= 200 && parseRow(part);
    if (!row) return { error: `Kiểm tra tên và định lượng ở mục ${rows.length + 1}. Mỗi tên dài tối đa 120 ký tự.` };
    rows.push(row);
  }
  return { rows };
}
