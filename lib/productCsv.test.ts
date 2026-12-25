import { describe, expect, it } from "vitest";
import { parseCsv } from "./admin";
import { productsToCsv, readProductRows } from "./productCsv";

const categories = [{ _id: "c1", name: "WiFi", slug: "wifi", label: "WiFi", isActive: true }];

describe("product CSV", () => {
  it("imports what it exports", () => {
    const csv = productsToCsv([{ _id: "1", productId: "P", name: "Cam, 3MP", description: "Good", price: 100, labelPrice: 120, stock: 4, category: { name: "WiFi", slug: "wifi" }, brand: "EZVIZ", sku: "A1", tags: ["ptz", "2k"], images: ["https://x.test/a.jpg"], isPublished: false }]);
    const { products, problems } = readProductRows(parseCsv(csv), categories);
    expect(problems).toEqual([]);
    expect(products[0]).toMatchObject({ name: "Cam, 3MP", price: 100, labelPrice: 120, stock: 4, category: "c1", sku: "A1", tags: ["ptz", "2k"], isPublished: false });
  });
  it("reports bad rows by line", () => {
    const row = { name: "A", description: "B", price: "x", stock: "1", category: "nope", sku: "S", images: "javascript:1" };
    expect(readProductRows([row, row], categories).problems).toHaveLength(7);
  });
});
