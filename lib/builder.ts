import type { Product } from "./shop";

export type Slot = { name: string; label: string; required: boolean; many: number };
export type Pick = { productId: string; variantSku?: string; quantity: number };
export type Build = Record<string, Pick[]>;
export type Part = Product & { attributes?: { name: string; value: string }[] };
export type BuildCheck = {
  items: { slot: string; productId: string; variantSku: string; name: string; option: string; quantity: number; price: number }[];
  checks: { id: string; status: "ok" | "problem" | "unknown"; message: string }[];
  missing: string[]; total: number; compatible: boolean; confirmed: boolean;
};

// A build fits in the address, so it can be saved as a bookmark or sent to someone: ?cpu=ID&memory=ID*2~SKU
export function writeBuild(build: Build): string {
  const query = new URLSearchParams();
  for (const [slot, picks] of Object.entries(build)) for (const { productId, variantSku, quantity } of picks) query.append(slot, `${productId}*${quantity}${variantSku ? `~${variantSku}` : ""}`);
  return query.toString();
}
export function readBuild(query: string, slots: Slot[]): Build {
  const params = new URLSearchParams(query);
  return Object.fromEntries(slots.flatMap(({ name, many }) => {
    const picks = params.getAll(name).flatMap((value) => { const match = /^(.{1,150})\*(\d{1,2})(?:~(.{1,60}))?$/.exec(value); return match && Number(match[2]) > 0 ? [{ productId: match[1], quantity: Math.min(10, Number(match[2])), ...(match[3] ? { variantSku: match[3] } : {}) }] : []; }).slice(0, many);
    return picks.length ? [[name, picks]] : [];
  }));
}
