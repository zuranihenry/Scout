// EAN-8, UPC-A, EAN-13 and GTIN-14
const BARCODE_PATTERN = /^\d{8,14}$/;

/** The digits of a typed barcode, or null if it isn't one. */
export function parseBarcode(text: string): string | null {
  // Printed barcodes are often spaced out, like 0 12345 67890 5
  const digits = text.replace(/\s/g, '');
  // The scanner reports EAN-13 codes starting with 0 as 12-digit UPC-A
  const barcode = digits.length === 13 && digits.startsWith('0') ? digits.slice(1) : digits;
  return BARCODE_PATTERN.test(barcode) ? barcode : null;
}

/** The barcode Discogs has for a release, for releases found without scanning one. */
export function releaseBarcode(identifiers: { type: string; value: string }[]): string {
  for (const identifier of identifiers) {
    const barcode = identifier.type === 'Barcode' ? parseBarcode(identifier.value.replace(/[^\d\s]/g, '')) : null;
    if (barcode) return barcode;
  }
  return '';
}

/** Spaced out the way it is printed under the bars. */
export function groupBarcode(code: string): string {
  if (code.length === 13) return `${code[0]} ${code.slice(1, 7)} ${code.slice(7)}`;
  if (code.length === 12) return `${code[0]} ${code.slice(1, 6)} ${code.slice(6, 11)} ${code[11]}`;
  return code;
}
