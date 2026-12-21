import { describe, expect, it } from "vitest";
import {
  computeGtinCheckDigit,
  expandUpceToUpca,
  isValidGtinChecksum,
  MAX_BARCODE_IMAGE_BYTES,
  validateBarcodeImageDimensions,
  validateBarcodeImageFile,
  validateDecodedBarcode,
  validateGtinCode,
} from "@/lib/barcode/gtin";

describe("GTIN barcode validation and UPC-E expansion", () => {
  it("computes and validates GS1 Mod-10 checksums for EAN-8, UPC-A, and EAN-13", () => {
    expect(computeGtinCheckDigit("893456313816")).toBe(5);
    expect(computeGtinCheckDigit("9638507")).toBe(4);
    expect(computeGtinCheckDigit("03600029145")).toBe(2);
    expect(computeGtinCheckDigit("not-digits")).toBeNull();

    expect(isValidGtinChecksum("8934563138165")).toBe(true);
    expect(isValidGtinChecksum("8934563138164")).toBe(false);
    expect(isValidGtinChecksum("96385074")).toBe(true);
    expect(isValidGtinChecksum("96385075")).toBe(false);
    expect(isValidGtinChecksum("036000291452")).toBe(true);
    expect(isValidGtinChecksum("036000291459")).toBe(false);
  });

  it("expands valid UPC-E codes across all GS1 rules and rejects invalid UPC-E", () => {
    expect(expandUpceToUpca("04252614")).toBe("042100005264");
    expect(expandUpceToUpca("01234531")).toBe("012300000451");
    expect(expandUpceToUpca("01234543")).toBe("012340000053");
    expect(expandUpceToUpca("01234558")).toBe("012345000058");
    expect(expandUpceToUpca("11234555")).toBe("112345000055");

    // Wrong check digit
    expect(expandUpceToUpca("01234559")).toBeNull();
    // Invalid number system (must be 0 or 1)
    expect(expandUpceToUpca("21234558")).toBeNull();
    // Wrong length
    expect(expandUpceToUpca("012345")).toBeNull();
  });

  it("validates decoded barcodes with format hints and expands UPC-E to GTIN-12 for lookup", () => {
    expect(validateDecodedBarcode("8934563138165", "EAN_13")).toEqual({
      valid: true,
      rawCode: "8934563138165",
      lookupCode: "8934563138165",
      format: "EAN_13",
      expandedFromUpce: false,
    });

    expect(validateDecodedBarcode("96385074", "EAN_8")).toEqual({
      valid: true,
      rawCode: "96385074",
      lookupCode: "96385074",
      format: "EAN_8",
      expandedFromUpce: false,
    });

    expect(validateDecodedBarcode("036000291452", "UPC_A")).toEqual({
      valid: true,
      rawCode: "036000291452",
      lookupCode: "036000291452",
      format: "UPC_A",
      expandedFromUpce: false,
    });

    expect(validateDecodedBarcode("01234558", "UPC_E")).toEqual({
      valid: true,
      rawCode: "01234558",
      lookupCode: "012345000058",
      format: "UPC_E",
      expandedFromUpce: true,
    });

    const badChecksum = validateDecodedBarcode("8934563138160", "EAN_13");
    expect(badChecksum.valid).toBe(false);
    if (!badChecksum.valid) {
      expect(badChecksum.reason).toBe("invalid_checksum");
    }

    const badLength = validateDecodedBarcode("89345631", "EAN_13");
    expect(badLength.valid).toBe(false);
    if (!badLength.valid) {
      expect(badLength.reason).toBe("unsupported_length");
    }

    const badChars = validateDecodedBarcode("893456313816A", "EAN_13");
    expect(badChars.valid).toBe(false);
    if (!badChars.valid) {
      expect(badChars.reason).toBe("invalid_characters");
    }
  });

  it("infers format when validating GTIN without a format hint", () => {
    expect(validateGtinCode("8934563138165")).toMatchObject({
      valid: true,
      format: "EAN_13",
      lookupCode: "8934563138165",
    });
    expect(validateGtinCode("036000291452")).toMatchObject({
      valid: true,
      format: "UPC_A",
      lookupCode: "036000291452",
    });
    expect(validateGtinCode("96385074")).toMatchObject({
      valid: true,
      format: "EAN_8",
      lookupCode: "96385074",
    });
    // 04252614 fails EAN-8 checksum (check digit would be 1) but passes UPC-E expansion!
    expect(validateGtinCode("04252614")).toMatchObject({
      valid: true,
      format: "UPC_E",
      lookupCode: "042100005264",
      expandedFromUpce: true,
    });
    expect(validateGtinCode("1234567890")).toMatchObject({
      valid: false,
      reason: "unsupported_length",
    });
  });

  it("enforces barcode photo file size, MIME type, and decoded pixel bounds", () => {
    expect(validateBarcodeImageFile({ type: "image/jpeg", size: 1024 })).toEqual({ valid: true });
    expect(validateBarcodeImageFile({ type: "image/png", size: MAX_BARCODE_IMAGE_BYTES })).toEqual({ valid: true });
    expect(validateBarcodeImageFile({ type: "image/webp", size: 512 })).toEqual({ valid: true });

    expect(validateBarcodeImageFile({ type: "image/gif", size: 512 }).valid).toBe(false);
    expect(validateBarcodeImageFile({ type: "image/svg+xml", size: 512 }).valid).toBe(false);
    expect(validateBarcodeImageFile({ type: "image/png", size: 0 }).valid).toBe(false);
    expect(
      validateBarcodeImageFile({ type: "image/jpeg", size: MAX_BARCODE_IMAGE_BYTES + 1 }).valid
    ).toBe(false);

    expect(validateBarcodeImageDimensions(1200, 800)).toEqual({ valid: true });
    expect(validateBarcodeImageDimensions(0, 800).valid).toBe(false);
    expect(validateBarcodeImageDimensions(6000, 6000).valid).toBe(false);
    expect(validateBarcodeImageDimensions(12000, 100).valid).toBe(false);
  });
});
