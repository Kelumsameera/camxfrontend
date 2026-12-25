import { describe, expect, it } from "vitest";
import { progressOf, statusLabel } from "./orders";
import { discountOf, safeImage } from "./shop";

describe("order progress", () => {
  it("places legacy statuses on the current timeline and hides it for closed orders", () => {
    expect(progressOf({ status: "shipped" })?.current).toBe(4);
    expect(progressOf({ status: "COMPLETED" })?.current).toBe(5);
    expect(progressOf({ status: "paid" })?.current).toBe(0);
    expect(progressOf({ status: "refunded" })).toBeNull();
    expect(statusLabel("something-new")).toBe("something-new");
  });
});

describe("product helpers", () => {
  it("only reports real discounts and safe image sources", () => {
    expect(discountOf(75, 100)).toBe(25);
    expect(discountOf(100, 100)).toBe(0);
    expect(discountOf(100)).toBe(0);
    expect(safeImage("javascript:alert(1)")).toBe("/placeholder.jpg");
    const resized = "https://res.cloudinary.com/x/image/upload/c_limit,w_1200,q_auto/v1/a.jpg";
    expect(safeImage("https://res.cloudinary.com/x/image/upload/v1/a.jpg")).toBe(resized);
    expect(safeImage(resized)).toBe(resized);
    expect(safeImage("//evil.test/a.jpg")).toBe("/placeholder.jpg");
  });
});
