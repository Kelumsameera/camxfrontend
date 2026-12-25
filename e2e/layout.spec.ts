import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { ADMIN, addToCart, expect, test } from "./helpers";

const SIZES = [{ width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }, { width: 1920, height: 1080 }];
const SHOP = ["/", "/products", "/products/SAMPLE-1", "/products/SAMPLE-11", "/compare", "/services", "/cart", "/checkout", "/quote", "/support", "/contact", "/faq", "/login", "/register", "/track-order", "/privacy-policy"];
const ADMIN_PAGES = ["", "/orders", "/products", "/products/SAMPLE-1", "/inventory", "/inventory/adjustments", "/inventory/serials", "/inventory/labels", "/inventory/locations", "/inventory/transfers", "/purchasing", "/pos", "/pos/report", "/pc-builder", "/support/replies", "/quotes", "/support", "/payments", "/customers", "/content", "/content/home", "/emails", "/settings", "/analytics"];

// Runs over a list of pages and names every problem, so one run shows all of them.
async function inspect(page: Page, paths: string[]) {
  const problems: string[] = [];
  for (const path of paths) {
    await page.setViewportSize(SIZES[2]);
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const extra = await page.evaluate(() => new Promise<number>((done) => requestAnimationFrame(() => done(document.documentElement.scrollWidth - document.documentElement.clientWidth))));
      if (extra > 1) problems.push(`${path} at ${size.width}px is ${extra}px too wide`);
    }
    for (const theme of ["light", "dark"]) {
      await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), theme === "dark");
      await page.setViewportSize(theme === "dark" ? SIZES[0] : SIZES[2]);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      for (const rule of violations) problems.push(`${path} ${theme}: ${rule.id}: ${rule.nodes.slice(0, 3).map((node) => `${node.target} ${node.any[0]?.message || ""}`.slice(0, 220)).join(" | ")}`);
    }
  }
  return problems;
}

test.describe("shop", () => {
  for (const half of [0, 1]) test(`pages fit every screen and pass the accessibility rules (${half + 1})`, async ({ page }) => {
    test.setTimeout(120_000);
    await addToCart(page, "SAMPLE-2");
    expect(await inspect(page, SHOP.filter((_, index) => index % 2 === half))).toEqual([]);
  });
  test("the shop works with the keyboard alone", async ({ page }) => {
    await page.setViewportSize(SIZES[0]);
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Open menu" });
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement)), "focus stays in the menu").toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();
  });
});
test.describe("admin", () => {
  test.use({ storageState: ADMIN });
  for (const half of [0, 1]) test(`pages fit every screen and pass the accessibility rules (${half + 1})`, async ({ page }) => {
    test.setTimeout(120_000);
    expect(await inspect(page, ADMIN_PAGES.filter((_, index) => index % 2 === half).map((path) => `/admin${path}`))).toEqual([]);
  });
});
