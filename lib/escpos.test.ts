import { describe, expect, it } from "vitest";
import { COLUMNS, encodeReceipt, layout, packPixels, receiptLines, type Line } from "./escpos";
import type { Order } from "./orders";

const order = { orderId: "ORD-12345678-long", createdAt: "2026-01-02T04:00:00Z", paymentMethod: "CASH", items: [{ name: "Camera with a very long name that cannot fit on one row", quantity: 2, unitPrice: 1500, serials: ["S1", "S2"], warrantyMonths: 12 }], subtotal: 3000, discountGiven: 100, total: 2900 } as unknown as Order;
const settings = { width: 58 as const, header: "Shop\nRoad 1", footer: "Come again", showBarcode: true };
const text = (bytes: Uint8Array) => String.fromCharCode(...bytes);

describe("thermal receipts", () => {
  it("never print past the paper", () => {
    for (const columns of Object.values(COLUMNS)) for (const line of receiptLines(order, settings, { received: 3000 })) for (const row of layout(line, columns)) expect(row.length).toBeLessThanOrEqual(columns);
    expect(layout({ left: "Total", right: "LKR 5" }, 32)).toEqual([`Total${" ".repeat(22)}LKR 5`]);
    expect(layout({ left: "x".repeat(70) }, 32).map((row) => row.length)).toEqual([32, 32, 6]);
    expect(layout({ left: "  2 x LKR 5" }, 32)).toEqual(["  2 x LKR 5"]);
  });
  it("carry the sale, the change, a barcode and a cut", () => {
    const bytes = encodeReceipt(receiptLines(order, settings, { received: 3000 }), 58);
    const all = text(bytes);
    expect([...bytes.slice(0, 2)]).toEqual([0x1b, 0x40]);
    for (const part of ["2 x LKR 1,500", "S/N S1, S2", "Warranty 12 months", "LKR 2,900", "02/01/2026", "\x1dkI\x0e{BORD-12345678"]) expect(all).toContain(part);
    expect(all).toMatch(/Change +LKR 100/);
    expect(all.endsWith("\x1dV\x42\x00")).toBe(true);
    expect(all).not.toContain("\x1bp");
    expect(text(encodeReceipt([], 80, { openDrawer: true }))).toContain("\x1bp\x00\x19\xfa");
  });
  it("draw what the printer has no letters for", () => {
    const lines: Line[] = [{ center: "ස්තුතියි" }, { left: "Plain" }];
    const drawn: string[] = [];
    const bytes = encodeReceipt(lines, 80, { draw: (value) => { drawn.push(value); return { bytes: Uint8Array.of(1, 2), widthBytes: 1, height: 2 }; } });
    expect(drawn).toEqual(["ස්තුතියි"]);
    expect(text(bytes)).toContain("\x1dv0\x00\x01\x00\x02\x00\x01\x02");
    expect(text(encodeReceipt(lines, 80))).toContain("?");
  });
  it("pack black pixels into bits", () => {
    const rgba = new Uint8ClampedArray(9 * 4).fill(255);
    rgba[0] = 0; rgba[8 * 4] = 0;
    expect([...packPixels(rgba, 9, 1).bytes]).toEqual([0x80, 0x80]);
  });
});
