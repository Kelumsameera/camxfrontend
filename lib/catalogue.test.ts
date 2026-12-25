import { describe, expect, it } from "vitest";
import { catalogueParams, withParam } from "./catalogue";

describe("catalogue links", () => {
  it("keeps known parameters only", () => {
    expect(catalogueParams({ q: " wifi ", brand: ["EZVIZ", "x"], evil: "1", page: "2" }).toString()).toBe("q=wifi&brand=EZVIZ&page=2");
  });
  it("returns to page 1 when a filter changes, but not when paging", () => {
    const current = new URLSearchParams("q=cam&page=3");
    expect(withParam(current, { onSale: "true" })).toBe("/products?q=cam&onSale=true");
    expect(withParam(current, { page: "4" })).toBe("/products?q=cam&page=4");
    expect(withParam(new URLSearchParams("q=a"), { q: null })).toBe("/products");
  });
});
