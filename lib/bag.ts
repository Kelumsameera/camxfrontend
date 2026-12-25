import { useSyncExternalStore } from "react";
import { track } from "./analytics";
import { preorderable, safeImage, type Product, type Variant } from "./shop";

export type BagItem = { _id: string; productId?: string; variantSku?: string; variantName?: string; name: string; price: number; labelPrice?: number; image: string; stock?: number; brand?: string };
export type CartItem = BagItem & { quantity: number };
export type WishlistItem = BagItem & { hasVariants?: boolean };

const CART = "CAMX_CART";
const WISHLIST = "CAMX_WISHLIST";
const EMPTY: never[] = [];
export const OPEN_CART = "camx:open-cart";
const cache: Record<string, { raw: string | null; value: unknown[] }> = {};

// Returns the same array until storage changes, as useSyncExternalStore requires.
function read<T>(key: string): T[] {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(key); } catch { return EMPTY; }
  if (cache[key]?.raw === raw) return cache[key].value as T[];
  let value: T[] = EMPTY;
  try { const parsed = JSON.parse(raw || "[]"); if (Array.isArray(parsed)) value = parsed.filter((item) => item && item._id); } catch { /* Corrupt data is treated as empty. */ }
  cache[key] = { raw, value };
  return value;
}

function write(key: string, value: unknown[]) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { return; }
  window.dispatchEvent(new Event("storage"));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export const getCart = () => read<CartItem>(CART);
export const getWishlist = () => read<WishlistItem>(WISHLIST);
export const setCart = (items: CartItem[]) => write(CART, items);
export const setWishlist = (items: WishlistItem[]) => write(WISHLIST, items);
export const useCart = () => useSyncExternalStore(subscribe, getCart, () => EMPTY as CartItem[]);
export const useWishlist = () => useSyncExternalStore(subscribe, getWishlist, () => EMPTY as WishlistItem[]);
// False during server rendering and hydration, when the stored bag is not known yet.
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export const lineKey = (item: BagItem) => `${item.productId || item._id}|${item.variantSku || ""}`;
export const cartLines = (items: CartItem[]) => items.map((item) => ({ productId: item.productId || item._id, quantity: item.quantity, ...(item.variantSku ? { variantSku: item.variantSku } : {}) }));

export function toBagItem(product: Product, variant?: Variant): BagItem {
  const source = variant || product;
  return { _id: product._id, productId: product.productId, name: product.name, price: source.price, labelPrice: source.labelPrice, image: safeImage(variant?.image || product.images?.[0]), stock: preorderable(product) ? product.preorder!.remaining : source.stock, brand: product.brand, ...(variant ? { variantSku: variant.sku, variantName: variant.name } : {}) };
}

// Returns how many were added after respecting stock.
export function addToCart(item: BagItem, quantity = 1): number {
  const cart = getCart();
  const existing = cart.find((line) => lineKey(line) === lineKey(item));
  const current = existing?.quantity || 0;
  const next = Math.min(current + quantity, item.stock ?? Infinity);
  if (next <= current) return 0;
  const line = { ...item, quantity: next };
  setCart(existing ? cart.map((entry) => (entry === existing ? line : entry)) : [...cart, line]);
  track("add_to_cart", [{ ...item, quantity: next - current }]);
  return next - current;
}

export function setQuantity(item: CartItem, quantity: number) {
  const next = Math.max(1, Math.min(quantity, item.stock ?? Infinity));
  setCart(getCart().map((line) => (lineKey(line) === lineKey(item) ? { ...line, quantity: next } : line)));
}

export function removeFromCart(item: CartItem) {
  setCart(getCart().filter((line) => lineKey(line) !== lineKey(item)));
  track("remove_from_cart", [item]);
}

// Returns true when the item is now saved.
export function toggleWishlist(item: WishlistItem): boolean {
  const list = getWishlist();
  if (list.some((entry) => entry._id === item._id)) { setWishlist(list.filter((entry) => entry._id !== item._id)); return false; }
  setWishlist([...list, item]);
  track("add_to_wishlist", [item]);
  return true;
}
