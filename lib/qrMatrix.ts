import QRCode from "qrcode";

export type QRMatrix = {
  data: boolean[];
  size: number;
};

export async function getQRMatrix(text: string, errorLevel: "L" | "M" | "Q" | "H" = "H"): Promise<QRMatrix> {
  const qr = QRCode.create(text, { errorCorrectionLevel: errorLevel });
  const { data, size } = qr.modules;
  return {
    data: Array.from(data).map((v) => v === 1),
    size,
  };
}

// Identify finder pattern cells (top-left, top-right, bottom-left 7x7 squares)
export function isFinderCell(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 8 && col < 8;
  const inTopRight = row < 8 && col >= size - 8;
  const inBottomLeft = row >= size - 8 && col < 8;
  return inTopLeft || inTopRight || inBottomLeft;
}
