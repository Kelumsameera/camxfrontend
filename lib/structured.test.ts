import { expect, test } from "vitest";
import type { Product } from "./shop";
import { gtinOf, productSchema } from "./structured";

const product = { _id: "1", productId: "P1", name: "Camera", price: 100, labelPrice: 100, stock: 2, images: ["/a.jpg"], isAvailable: true } as unknown as Product;
test("only valid public barcodes are published", () => {
  expect(gtinOf("4006381333931")).toBe("4006381333931");
  expect(gtinOf("4006381333930")).toBeUndefined();
  expect(gtinOf("2000000000060")).toBeUndefined();
  expect(gtinOf("ABC")).toBeUndefined();
});
test("each option is described with its own price and stock", () => {
  expect(productSchema(product, "https://x.lk")).toMatchObject({ "@type": "Product", offers: { price: 100, availability: "https://schema.org/InStock" } });
  const group = productSchema({ ...product, variants: [{ sku: "A", name: "Black", price: 100, labelPrice: 100, stock: 0 }, { sku: "B", name: "White", price: 120, labelPrice: 120, stock: 3 }] } as unknown as Product, "https://x.lk");
  expect(group).toMatchObject({ "@type": "ProductGroup", hasVariant: [{ sku: "A", offers: { availability: "https://schema.org/OutOfStock" } }, { sku: "B", offers: { price: 120 } }] });
});
