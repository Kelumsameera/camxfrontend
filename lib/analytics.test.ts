import { expect, test } from "vitest";
import { cleanUrl, isPersonal, isPrivatePath, sourceOf } from "./analytics";

test("addresses are stripped of anything personal", () => {
  expect(cleanUrl("https://camx.lk/support/T-1?key=secret&utm_source=x")).toBe("https://camx.lk/private?utm_source=x");
  expect(cleanUrl("https://camx.lk/products?q=nimal%40x.lk&category=cctv")).toBe("https://camx.lk/products?category=cctv");
  expect(isPrivatePath("/orders/ORD-1")).toBe(true);
  expect(isPrivatePath("/support")).toBe(false);
  expect(isPrivatePath("/quote")).toBe(false);
});
test("search words that look like contact details are recognised", () => {
  expect(isPersonal("077 123 4567")).toBe(true);
  expect(isPersonal("a@b.lk")).toBe(true);
  expect(isPersonal("4 MP camera 1080p")).toBe(false);
});
test("campaigns are read from the landing address", () => {
  expect(sourceOf("https://camx.lk/?utm_source=facebook&utm_medium=cpc&utm_campaign=New")).toMatchObject({ source: "facebook", medium: "cpc", campaign: "New" });
  expect(sourceOf("https://camx.lk/?gclid=abc")).toMatchObject({ source: "google", medium: "cpc" });
  expect(sourceOf("https://camx.lk/?utm_source=a%40b.lk")).toBeNull();
  expect(sourceOf("https://camx.lk/")).toBeNull();
});
