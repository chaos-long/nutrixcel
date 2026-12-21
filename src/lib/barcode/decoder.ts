import type { BarcodeFormat, DecodeHintType } from "@zxing/library";
import {
  validateBarcodeImageDimensions,
  validateDecodedBarcode,
  type GtinValidationSuccess,
  type SupportedBarcodeFormat,
} from "./gtin";

const MAX_CANVAS_EDGE = 1600;
const QUIET_ZONE_PADDING = 16;

export type BarcodeDecodeOutcome =
  | { ok: true; result: GtinValidationSuccess }
  | { ok: false; message: string };

function createAbortError(): DOMException {
  return new DOMException("Aborted", "AbortError");
}

function loadImage(
  imageUrl: string,
  signal?: AbortSignal
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const img = new Image();
    img.decoding = "async";

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal?.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      cleanup();
      img.src = "";
      reject(createAbortError());
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    img.onload = () => {
      cleanup();
      resolve(img);
    };

    img.onerror = () => {
      cleanup();
      reject(new Error("Không thể đọc ảnh mã vạch. Vui lòng chọn ảnh khác."));
    };

    img.src = imageUrl;
  });
}

function renderBoundedCanvas(
  img: HTMLImageElement,
  rotate90 = false
): HTMLCanvasElement {
  const srcWidth = img.naturalWidth;
  const srcHeight = img.naturalHeight;
  const scale = Math.min(1, MAX_CANVAS_EDGE / Math.max(srcWidth, srcHeight));
  const drawWidth = Math.max(1, Math.round(srcWidth * scale));
  const drawHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = (rotate90 ? drawHeight : drawWidth) + QUIET_ZONE_PADDING * 2;
  canvas.height = (rotate90 ? drawWidth : drawHeight) + QUIET_ZONE_PADDING * 2;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không hỗ trợ xử lý ảnh cục bộ.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  if (rotate90) {
    ctx.translate(canvas.width - QUIET_ZONE_PADDING, QUIET_ZONE_PADDING);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, 0, 0, drawWidth, drawHeight);
  } else {
    ctx.drawImage(
      img,
      QUIET_ZONE_PADDING,
      QUIET_ZONE_PADDING,
      drawWidth,
      drawHeight
    );
  }
  return canvas;
}

/**
 * Decodes an EAN-8, EAN-13, UPC-A, or UPC-E barcode locally in the browser
 * from a local image URL (e.g. an object URL) without transmitting any image bytes.
 */
export async function decodeBarcodeFromImageUrl(
  imageUrl: string,
  signal?: AbortSignal
): Promise<BarcodeDecodeOutcome> {
  if (signal?.aborted) throw createAbortError();

  let img: HTMLImageElement;
  try {
    img = await loadImage(imageUrl, signal);
  } catch (err) {
    if (signal?.aborted) throw createAbortError();
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Không thể đọc ảnh mã vạch. Vui lòng chọn ảnh khác.",
    };
  }

  if (signal?.aborted) throw createAbortError();

  const dimCheck = validateBarcodeImageDimensions(
    img.naturalWidth,
    img.naturalHeight
  );
  if (!dimCheck.valid) {
    return { ok: false, message: dimCheck.message };
  }

  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
    await Promise.all([import("@zxing/browser"), import("@zxing/library")]);

  if (signal?.aborted) throw createAbortError();

  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);

  const reader = new BrowserMultiFormatReader(hints);
  const formatMap = new Map<BarcodeFormat, SupportedBarcodeFormat>([
    [BarcodeFormat.EAN_13, "EAN_13"],
    [BarcodeFormat.EAN_8, "EAN_8"],
    [BarcodeFormat.UPC_A, "UPC_A"],
    [BarcodeFormat.UPC_E, "UPC_E"],
  ]);

  let decoded: ReturnType<InstanceType<typeof BrowserMultiFormatReader>["decodeFromCanvas"]> | null = null;
  for (const rotate90 of [false, true]) {
    if (signal?.aborted) throw createAbortError();
    const canvas = renderBoundedCanvas(img, rotate90);
    try {
      decoded = reader.decodeFromCanvas(canvas);
      break;
    } catch (err) {
      if (signal?.aborted) throw createAbortError();
      if (err instanceof DOMException && err.name === "AbortError") throw err;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  if (signal?.aborted) throw createAbortError();
  if (!decoded) {
    return {
      ok: false,
      message:
        "Không đọc được mã vạch rõ nét trong ảnh. Hãy chụp lại gần hơn, đủ sáng hoặc nhập số mã vạch thủ công bên dưới.",
    };
  }

  const format = formatMap.get(decoded.getBarcodeFormat());
  if (!format) {
    return {
      ok: false,
      message:
        "Định dạng mã vạch không được hỗ trợ. Chỉ hỗ trợ EAN-8, EAN-13, UPC-A và UPC-E.",
    };
  }

  const validation = validateDecodedBarcode(decoded.getText(), format);
  if (!validation.valid) {
    return { ok: false, message: validation.message };
  }

  return { ok: true, result: validation };
}
