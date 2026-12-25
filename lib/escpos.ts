import type { Order } from "./orders";
import type { Location, ReceiptSettings } from "./stock";

// Receipts as ESC/POS, the command language of nearly all thermal receipt printers.
export type Line = { left?: string; right?: string; center?: string; bold?: boolean; big?: boolean; rule?: boolean; barcode?: string };
type ReceiptOrder = Order & { customerPhone?: string };

const [ESC, GS] = [0x1b, 0x1d];
export const COLUMNS = { 58: 32, 80: 48 } as const;
export const DOTS = { 58: 384, 80: 576 } as const;
const money = (value?: number) => `LKR ${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const when = (value?: string) => (value ? new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export function receiptLines(order: ReceiptOrder, settings: ReceiptSettings, { received = 0, branch }: { received?: number; branch?: Location } = {}): Line[] {
  const number = order.orderId.slice(0, 12);
  const centered = (text?: string) => (text || "").split("\n").filter(Boolean).map((center): Line => ({ center }));
  const row = (left: string, right?: string): Line[] => (right ? [{ left, right }] : []);
  return [
    { center: "CAMX", bold: true, big: true }, ...centered(settings.header), ...centered(branch && [branch.name, branch.address, branch.phone].filter(Boolean).join(", ")), { rule: true },
    ...row("Order", number), ...row("Date", when(order.createdAt)), ...row("Customer", order.customerName), ...row("Phone", order.customerPhone), ...row("Paid by", order.paymentMethod === "CARD" ? "Card" : "Cash"), { rule: true },
    ...order.items.flatMap((item): Line[] => [{ left: `${item.name}${item.variantName ? ` (${item.variantName})` : ""}` }, { left: `  ${item.quantity} x ${money(item.unitPrice)}`, right: money(item.quantity * item.unitPrice) }, ...(item.serials?.length ? [{ left: `  S/N ${item.serials.join(", ")}` }] : []), ...(item.warrantyMonths ? [{ left: `  Warranty ${item.warrantyMonths} months` }] : [])]),
    { rule: true }, ...row("Subtotal", money(order.subtotal)), ...(order.discountGiven ? row("Discount", `-${money(order.discountGiven)}`) : []), { left: "TOTAL", right: money(order.total), bold: true },
    ...(received > 0 && received >= order.total ? [...row("Cash received", money(received)), ...row("Change", money(received - order.total))] : []), { rule: true },
    { center: "THANK YOU", bold: true }, ...centered(settings.footer), ...(settings.showBarcode ? [{ barcode: number }] : []),
  ];
}

function wrap(text: string, width: number): string[] {
  const rows: string[] = [];
  let row = "";
  for (const word of text.replace(/[\s\u00a0]+$/, "").split(/(?<= )(?! )/)) {
    if ((row + word).trimEnd().length <= width) { row += word; continue; }
    if (row.trim()) rows.push(row.trimEnd());
    row = word;
    while (row.trimEnd().length > width) { rows.push(row.slice(0, width)); row = row.slice(width); }
  }
  return row.trim() ? [...rows, row.trimEnd()] : rows;
}
// Lays one line out in fixed columns.
export function layout(line: Line, columns: number): string[] {
  const width = line.big ? Math.floor(columns / 2) : columns;
  if (line.rule) return ["-".repeat(columns)];
  if (line.center !== undefined) return wrap(line.center, width);
  const [left, right] = [line.left || "", line.right || ""];
  if (!right) return wrap(left, width);
  if (left.length + right.length + 1 <= width) return [left + right.padStart(width - left.length)];
  return [...wrap(left, width), ...wrap(right, width).map((text) => text.padStart(width))];
}

// One picture row per dot line; used for text the printer has no letters for, such as Sinhala and Tamil.
export type Raster = { bytes: Uint8Array; widthBytes: number; height: number };
export type Draw = (text: string, style: { center: boolean; bold: boolean; big: boolean }) => Raster;

export function encodeReceipt(lines: Line[], width: 58 | 80, { draw, openDrawer = false }: { draw?: Draw; openDrawer?: boolean } = {}): Uint8Array {
  const out: number[] = [ESC, 0x40];
  if (openDrawer) out.push(ESC, 0x70, 0, 25, 250);
  for (const line of lines) {
    if (line.barcode) {
      if (!/^[\x20-\x7e]{1,40}$/.test(line.barcode)) continue;
      const data = [...`{B${line.barcode.replace(/\{/g, "{{")}`].map((char) => char.charCodeAt(0));
      out.push(ESC, 0x61, 1, GS, 0x68, 60, GS, 0x77, width === 58 ? 1 : 2, GS, 0x6b, 73, data.length, ...data, 0x0a);
      continue;
    }
    const center = line.center !== undefined;
    out.push(ESC, 0x61, center ? 1 : 0, ESC, 0x45, line.bold ? 1 : 0, GS, 0x21, line.big ? 0x11 : 0);
    const full = `${line.left || ""}${line.right || ""}${line.center || ""}`;
    if (draw && /[^\x20-\x7e]/.test(full)) {
      const pieces = center ? [line.center!] : [line.left, line.right && line.right.padStart(COLUMNS[width])].filter((text): text is string => Boolean(text));
      for (const text of pieces) { const { bytes, widthBytes, height } = draw(text, { center, bold: Boolean(line.bold), big: Boolean(line.big) }); out.push(GS, 0x76, 0x30, 0, widthBytes & 255, widthBytes >> 8, height & 255, height >> 8); for (const byte of bytes) out.push(byte); }
      continue;
    }
    for (const text of layout(line, COLUMNS[width])) { for (const char of text) { const code = char.charCodeAt(0); out.push(code >= 0x20 && code <= 0x7e ? code : 0x3f); } out.push(0x0a); }
  }
  // Feed past the cutter, then a partial cut. Printers without a cutter ignore it.
  out.push(ESC, 0x61, 0, GS, 0x21, 0, ESC, 0x64, 4, GS, 0x56, 66, 0);
  return Uint8Array.from(out);
}

export function packPixels(rgba: Uint8ClampedArray, width: number, height: number): Raster {
  const widthBytes = Math.ceil(width / 8);
  const bytes = new Uint8Array(widthBytes * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (rgba[(y * width + x) * 4] < 128) bytes[y * widthBytes + (x >> 3)] |= 0x80 >> (x & 7);
  return { bytes, widthBytes, height };
}
// Draws one paragraph with the computer's own fonts.
export const canvasDraw = (paper: 58 | 80): Draw => (text, { center, bold, big }) => {
  const width = DOTS[paper];
  const size = big ? 44 : 22;
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const font = `${bold ? "bold " : ""}${size}px "Noto Sans Sinhala", "Iskoola Pota", "Nirmala UI", monospace`;
  pen.font = font;
  const rows: string[] = [""];
  for (const word of text.trim().split(/\s+/)) { const next = `${rows.at(-1)} ${word}`.trim(); if (rows.at(-1) && pen.measureText(next).width > width) rows.push(word); else rows[rows.length - 1] = next; }
  const height = Math.ceil(size * 1.45);
  canvas.width = width; canvas.height = height * rows.length;
  pen.fillStyle = "#fff"; pen.fillRect(0, 0, width, canvas.height);
  pen.fillStyle = "#000"; pen.font = font; pen.textBaseline = "middle";
  const right = !center && /^\s/.test(text);
  pen.textAlign = center ? "center" : right ? "right" : "left";
  rows.forEach((row, index) => pen.fillText(row, center ? width / 2 : right ? width : 0, height * (index + 0.5), width));
  return packPixels(pen.getImageData(0, 0, width, canvas.height).data, width, canvas.height);
};
