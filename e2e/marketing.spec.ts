import type { Page } from "@playwright/test";
import { ADMIN, addToCart, api, expect, field, test } from "./helpers";

test.describe.configure({ mode: "serial" });
const TAG_HOSTS = /^https:\/\/[^/]*(googletagmanager|google-analytics|doubleclick|googleadservices|facebook)\./;
const TAGS = { ga4: "G-TEST12345", googleAds: "AW-123456789", googleAdsPurchase: "AbCdEf_123", metaPixel: "123456789012345", googleVerification: "google-test-verification-code" };

// No request reaches Google or Meta: every one is recorded and answered here.
async function record(page: Page) {
  const requests: string[] = [];
  await page.route(TAG_HOSTS, (route) => { requests.push(route.request().url()); return route.fulfill({ contentType: "text/javascript", body: "" }); });
  return requests;
}
const sent = (page: Page) => page.evaluate(() => ({ google: (window.dataLayer || []).map((entry) => Array.from(entry as ArrayLike<unknown>)), meta: window.fbq?.queue || [] }));
type Sent = Awaited<ReturnType<typeof sent>>;
const events = (list: Sent, name: string) => list.google.filter((entry) => entry[0] === "event" && entry[1] === name);

test("tags are switched on in the settings", async ({ browser, page }) => {
  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto("/admin/settings");
  await admin.getByLabel("Google Analytics 4").fill(TAGS.ga4);
  await admin.getByLabel("Meta Pixel").fill(TAGS.metaPixel);
  await admin.getByLabel("Google Ads", { exact: false }).first().fill(TAGS.googleAds);
  await admin.getByLabel("Google Ads purchase label").fill(TAGS.googleAdsPurchase);
  await admin.getByLabel("Google Search Console code").fill(TAGS.googleVerification);
  await admin.getByRole("button", { name: "Save settings" }).click();
  await expect(admin.getByText(/^Settings saved/)).toBeVisible();
  await expect(async () => { await page.goto("/"); await expect(page.locator('meta[name="google-site-verification"]')).toHaveAttribute("content", TAGS.googleVerification, { timeout: 500 }); }).toPass({ timeout: 15_000, intervals: [500] });
  await admin.context().close();
});

test("nothing loads before consent or after declining", async ({ page }) => {
  const requests = await record(page);
  await page.goto("/?utm_source=facebook&utm_campaign=test");
  const banner = page.getByRole("region", { name: "Cookies" });
  await expect(banner).toBeVisible();
  await page.goto("/products/SAMPLE-1");
  await banner.getByRole("button", { name: "Decline" }).click();
  await page.goto("/products/SAMPLE-2");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await expect(banner).toBeHidden();
  expect(requests).toEqual([]);
  expect((await page.context().cookies()).filter((cookie) => /^_(ga|fb|gcl)/.test(cookie.name))).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem("CAMX_SOURCE"))).toBeNull();
});

test("statistics alone never load advertising tags", async ({ page }) => {
  const requests = await record(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Choose" }).click();
  await page.getByLabel("Statistics about visits").check();
  await page.getByRole("button", { name: "Save choice" }).click();
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  expect(requests.every((url) => url.includes("id=G-TEST12345"))).toBe(true);
  const { google, meta } = await sent(page);
  expect(google.find((entry) => entry[0] === "consent" && entry[1] === "default")![2]).toMatchObject({ analytics_storage: "denied", ad_storage: "denied" });
  expect(google.find((entry) => entry[0] === "consent" && entry[1] === "update")![2]).toMatchObject({ analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied" });
  expect(meta).toEqual([]);

  // Withdrawing works from the footer.
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await page.getByRole("button", { name: "Decline" }).click();
  await page.waitForLoadState("load");
  await expect.poll(() => page.evaluate(() => Boolean(document.getElementById("google-tag")))).toBe(false);
});

test("a purchase is reported once, without personal details, and keeps its campaign", async ({ page, browser }) => {
  await record(page);
  await page.goto("/?utm_source=facebook&utm_medium=cpc&utm_campaign=launch");
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await addToCart(page, "SAMPLE-3");
  await expect.poll(async () => events(await sent(page), "add_to_cart").length).toBe(1);
  const names = (await sent(page)).google.filter((entry) => entry[0] === "event").map((entry) => entry[1]);
  expect(names.slice(0, 2)).toEqual(["page_view", "view_item"]);
  await page.goto("/checkout");
  await field(page, /^(Full name|Name)/).fill("Private Person");
  await field(page, "Phone").fill("0719999999");
  await field(page, "Address").first().fill("9 Secret Lane");
  await field(page, "City").fill("Colombo");
  await field(page, "Email").fill("private.person@camx.test");
  await page.getByRole("button", { name: /^Place order/ }).click();
  await expect(page.getByRole("heading", { name: /your order is placed/ })).toBeVisible();
  const list = await sent(page);
  const [purchase] = events(list, "purchase");
  const orderId = (purchase[2] as { transaction_id: string }).transaction_id;
  expect(purchase[2]).toMatchObject({ currency: "LKR", send_to: TAGS.ga4 });
  expect(events(list, "conversion")[0][2]).toMatchObject({ send_to: `${TAGS.googleAds}/${TAGS.googleAdsPurchase}`, transaction_id: orderId });
  expect(list.meta.filter((entry) => (entry as unknown[])[1] === "Purchase")).toHaveLength(1);
  expect(JSON.stringify(list)).not.toMatch(/Private|Secret|0719999999|camx\.test/i);

  // Opening the order's own page must not reveal its address to anyone.
  await page.getByRole("link", { name: "Track this order" }).click();
  await expect(page.getByRole("heading", { name: "Track an order" })).toBeVisible();
  const later = await sent(page);
  expect(events(later, "purchase")).toHaveLength(1);
  expect(JSON.stringify(later.google.filter((entry) => entry[0] === "set"))).not.toContain(orderId);

  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto("/admin/analytics");
  await expect(admin.getByRole("row", { name: /facebook cpc launch 1/ })).toBeVisible();
  await api(admin, "PUT", "/api/settings", { marketing: { ga4: "", googleAds: "", googleAdsPurchase: "", metaPixel: "", googleVerification: "" } });
  await admin.context().close();
});

test("the product feed and page data agree", async ({ page, request }) => {
  const feed = await (await request.get("/feed.xml")).text();
  const item = feed.split("<item>").find((part) => part.includes("<g:id>SAMPLE-4</g:id>"))!;
  expect(item).toContain("<g:availability>out_of_stock</g:availability>");
  await page.goto("/products/SAMPLE-4");
  const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
  const product = data.find((entry) => entry["@type"] === "Product");
  expect(product.offers.availability).toBe("https://schema.org/OutOfStock");
  expect(item).toContain(`${product.offers.price} LKR`);
  expect(data.some((entry) => entry["@type"] === "BreadcrumbList")).toBe(true);
  await page.goto("/products/SAMPLE-11");
  expect(await page.locator('script[type="application/ld+json"]').first().textContent()).toContain('"ProductGroup"');
});
