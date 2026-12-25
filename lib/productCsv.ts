import { toCsv } from "./admin";
import type { CategoryOption } from "./categories";
import { nameOf, slugOf, type Product } from "./shop";

export const CSV_COLUMNS = ["name", "description", "price", "labelPrice", "costPrice", "stock", "category", "brand", "sku", "barcode", "tags", "images", "published"] as const;
type AdminProduct = Product & { costPrice?: number };

export const productsToCsv = (products: AdminProduct[]) => toCsv([[...CSV_COLUMNS], ...products.map((item) => [item.name, item.description, item.price, item.labelPrice, item.costPrice, item.stock, slugOf(item.category) || nameOf(item.category), item.brand, item.sku, item.barcode, (item.tags || []).join("|"), item.images.join("|"), item.isPublished === false ? "no" : "yes"])]);

// Checks every row before anything is sent, so problems are reported by line.
export function readProductRows(rows: Record<string, string>[], categories: CategoryOption[]) {
  const problems: string[] = [];
  const skus = new Set<string>();
  const products = rows.map((row, index) => {
    const line = `Row ${index + 2}`;
    const category = categories.find((item) => item.slug === row.category || item.name.toLowerCase() === row.category?.toLowerCase());
    const number = (key: string) => { const value = Number((row[key] || "").replace(/,/g, "")); if (!Number.isFinite(value) || value < 0) problems.push(`${line}: ${key} must be a positive number.`); return value; };
    const images = (row.images || "").split("|").map((item) => item.trim()).filter(Boolean);
    if (!row.name) problems.push(`${line}: name is missing.`);
    if (!row.description) problems.push(`${line}: description is missing.`);
    if (!row.price) problems.push(`${line}: price is missing.`);
    if (!category) problems.push(`${line}: category "${row.category || ""}" does not exist.`);
    if (!images.length || images.some((image) => !/^(https:\/\/|\/(?!\/))/.test(image))) problems.push(`${line}: images need at least one https:// address, separated by |.`);
    if (row.sku) { if (skus.has(row.sku)) problems.push(`${line}: SKU ${row.sku} is repeated in this file.`); skus.add(row.sku); }
    return { name: row.name, description: row.description, price: number("price"), ...(row.labelPrice && { labelPrice: number("labelPrice") }), ...(row.costPrice && { costPrice: number("costPrice") }), stock: number("stock"), category: category?._id, brand: row.brand || "No Brand", sku: row.sku || "", barcode: row.barcode || "", tags: (row.tags || "").split("|").map((tag) => tag.trim()).filter(Boolean), images, isPublished: !/^(no|false|0)$/i.test(row.published || "") };
  });
  return { products, problems };
}
