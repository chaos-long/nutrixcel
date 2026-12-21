export const MAX_BARCODE_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_BARCODE_IMAGE_PIXELS = 25_000_000;
export const MAX_BARCODE_IMAGE_DIMENSION = 10_000;

export const ALLOWED_BARCODE_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type SupportedBarcodeFormat = "EAN_8" | "EAN_13" | "UPC_A" | "UPC_E";

export interface GtinValidationSuccess {
  valid: true;
  rawCode: string;
  lookupCode: string;
  format: SupportedBarcodeFormat;
  expandedFromUpce: boolean;
}

export interface GtinValidationFailure {
  valid: false;
  reason:
    | "invalid_characters"
    | "unsupported_length"
    | "invalid_upce"
    | "invalid_checksum";
  message: string;
}

export type GtinValidationResult =
  | GtinValidationSuccess
  | GtinValidationFailure;

/**
 * Computes the standard GS1 Mod-10 check digit for GTIN-8, GTIN-12 (UPC-A),
 * GTIN-13 (EAN-13), or GTIN-14 payloads (all digits except the final check digit).
 */
export function computeGtinCheckDigit(digitsWithoutCheck: string): number | null {
  if (!/^\d+$/.test(digitsWithoutCheck)) return null;
  let sum = 0;
  for (let i = digitsWithoutCheck.length - 1, pos = 0; i >= 0; i--, pos++) {
    const digit = digitsWithoutCheck.charCodeAt(i) - 48;
    sum += pos % 2 === 0 ? digit * 3 : digit;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Validates the GS1 Mod-10 check digit on a complete numeric GTIN string.
 */
export function isValidGtinChecksum(code: string): boolean {
  if (!/^\d{2,}$/.test(code)) return false;
  const expected = computeGtinCheckDigit(code.slice(0, -1));
  return expected !== null && expected === code.charCodeAt(code.length - 1) - 48;
}

/**
 * Expands an 8-digit UPC-E code (number system 0 or 1 + 6 digits + check digit)
 * to its 12-digit UPC-A (GTIN-12) equivalent and verifies its Mod-10 checksum.
 * Returns null if the UPC-E format or checksum is invalid.
 */
export function expandUpceToUpca(upce: string): string | null {
  if (!/^[01]\d{7}$/.test(upce)) return null;
  const numberSystem = upce[0];
  const d1 = upce[1];
  const d2 = upce[2];
  const d3 = upce[3];
  const d4 = upce[4];
  const d5 = upce[5];
  const d6 = upce[6];
  const checkDigit = upce[7];

  let body: string;
  if (d6 === "0" || d6 === "1" || d6 === "2") {
    body = `${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  } else if (d6 === "3") {
    body = `${d1}${d2}${d3}00000${d4}${d5}`;
  } else if (d6 === "4") {
    body = `${d1}${d2}${d3}${d4}00000${d5}`;
  } else {
    body = `${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  }

  const upca = `${numberSystem}${body}${checkDigit}`;
  return isValidGtinChecksum(upca) ? upca : null;
}

export function validateDecodedBarcode(
  rawInput: string,
  format: SupportedBarcodeFormat
): GtinValidationResult {
  const code = rawInput.trim();
  if (!/^\d+$/.test(code)) {
    return {
      valid: false,
      reason: "invalid_characters",
      message: "Mã vạch đọc được chứa ký tự không phải chữ số.",
    };
  }

  if (format === "UPC_E") {
    if (code.length !== 8 || (code[0] !== "0" && code[0] !== "1")) {
      return {
        valid: false,
        reason: "invalid_upce",
        message: "Mã UPC-E không đúng định dạng 8 chữ số hợp lệ.",
      };
    }
    const expanded = expandUpceToUpca(code);
    if (!expanded) {
      return {
        valid: false,
        reason: "invalid_checksum",
        message:
          "Mã vạch UPC-E sai chữ số kiểm tra. Hãy chụp lại rõ hơn hoặc nhập thủ công.",
      };
    }
    return {
      valid: true,
      rawCode: code,
      lookupCode: expanded,
      format: "UPC_E",
      expandedFromUpce: true,
    };
  }

  const expectedLength = format === "EAN_8" ? 8 : format === "UPC_A" ? 12 : 13;
  if (code.length !== expectedLength) {
    return {
      valid: false,
      reason: "unsupported_length",
      message: `Mã vạch ${format} cần đúng ${expectedLength} chữ số.`,
    };
  }

  if (!isValidGtinChecksum(code)) {
    return {
      valid: false,
      reason: "invalid_checksum",
      message:
        "Mã vạch đọc được sai chữ số kiểm tra. Hãy chụp lại rõ hơn hoặc nhập thủ công.",
    };
  }

  return {
    valid: true,
    rawCode: code,
    lookupCode: code,
    format,
    expandedFromUpce: false,
  };
}

export function validateGtinCode(
  rawInput: string,
  formatHint?: SupportedBarcodeFormat
): GtinValidationResult {
  if (formatHint) {
    return validateDecodedBarcode(rawInput, formatHint);
  }
  const code = rawInput.trim();
  if (!/^\d+$/.test(code)) {
    return {
      valid: false,
      reason: "invalid_characters",
      message: "Mã vạch chỉ được gồm chữ số.",
    };
  }
  if (code.length === 13) return validateDecodedBarcode(code, "EAN_13");
  if (code.length === 12) return validateDecodedBarcode(code, "UPC_A");
  if (code.length === 8) {
    const ean8 = validateDecodedBarcode(code, "EAN_8");
    if (ean8.valid) return ean8;
    if (code[0] === "0" || code[0] === "1") {
      const upce = validateDecodedBarcode(code, "UPC_E");
      if (upce.valid) return upce;
    }
    return {
      valid: false,
      reason: "invalid_checksum",
      message:
        "Mã vạch 8 chữ số sai chữ số kiểm tra. Hãy kiểm tra lại mã trên bao bì.",
    };
  }
  return {
    valid: false,
    reason: "unsupported_length",
    message: "Chỉ hỗ trợ mã vạch chuẩn EAN-8, EAN-13, UPC-A hoặc UPC-E.",
  };
}

export function validateBarcodeImageFile(file: {
  type: string;
  size: number;
}): { valid: true } | { valid: false; message: string } {
  if (
    !(ALLOWED_BARCODE_IMAGE_TYPES as readonly string[]).includes(file.type) ||
    file.size <= 0 ||
    file.size > MAX_BARCODE_IMAGE_BYTES
  ) {
    return {
      valid: false,
      message: "Chọn ảnh mã vạch JPEG, PNG hoặc WebP hợp lệ, tối đa 10 MiB.",
    };
  }
  return { valid: true };
}

export function validateBarcodeImageDimensions(
  width: number,
  height: number
): { valid: true } | { valid: false; message: string } {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    width > MAX_BARCODE_IMAGE_DIMENSION ||
    height > MAX_BARCODE_IMAGE_DIMENSION ||
    width * height > MAX_BARCODE_IMAGE_PIXELS
  ) {
    return {
      valid: false,
      message: "Kích thước ảnh mã vạch không hợp lệ hoặc quá lớn để giải mã trên thiết bị.",
    };
  }
  return { valid: true };
}
