import { ADMIN, expect, field, mailTo, test } from "./helpers";

test.describe.configure({ mode: "serial" });

test("staff fill in details from a template and shoppers see them", async ({ browser, page }) => {
  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto("/admin/spec-templates");
  await admin.getByRole("button", { name: "Add a template" }).click();
  await admin.getByRole("textbox", { name: "Name", exact: true }).fill("Test cameras");
  await admin.getByLabel("Specification names").fill("Resolution\nLens");
  await admin.getByRole("button", { name: "Save", exact: true }).click();
  await expect(admin.getByRole("cell", { name: "Resolution, Lens" })).toBeVisible();

  await admin.goto("/admin/products/SAMPLE-1");
  await admin.getByLabel("Start from a template").selectOption({ label: "Test cameras" });
  await admin.getByLabel("Value 1").fill("3 megapixel");
  await admin.getByLabel("Value 2").fill("4 mm");
  await admin.getByRole("button", { name: "Add a compatible item" }).click();
  await admin.getByLabel("Device, app or system 1").fill("Test recorder");
  await admin.getByLabel("Condition").selectOption("new");
  await admin.getByLabel("Warranty (months)").fill("24");
  await admin.getByRole("button", { name: "Add a YouTube video" }).click();
  await admin.getByLabel("YouTube address 1").fill("https://www.youtube.com/watch?v=abcdefghijk");
  await admin.getByRole("button", { name: "Save changes" }).click();
  await admin.waitForURL("**/admin/products");
  await admin.context().close();

  await expect(async () => { await page.goto("/products/SAMPLE-1"); await expect(page.getByText("3 megapixel")).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 40_000, intervals: [1000] });
  await expect(page.getByText("2 years warranty")).toBeVisible();
  await expect(page.getByText("Not confirmed", { exact: true })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ contentType: "text/html", body: "video" }));
  await page.getByRole("button", { name: /^Play Sample product 1 video 1/ }).click();
  await expect(page.frameLocator("iframe").getByText("video")).toBeVisible();
});

test("products are compared side by side", async ({ page }) => {
  for (const id of ["SAMPLE-1", "SAMPLE-2"]) { await page.goto(`/products/${id}`); await page.getByLabel("Compare", { exact: true }).check(); }
  await page.getByRole("link", { name: "View comparison (2)" }).click();
  const row = page.getByRole("row", { name: /^Resolution/ });
  await expect(row).toContainText("3 megapixel");
  await expect(row, "missing values are not guessed").toContainText("Not stated");
  await page.getByRole("button", { name: "Remove Sample product 1", exact: true }).click();
  await expect(page.getByRole("row", { name: /^Resolution/ })).toHaveCount(0);
});

test("a shopper asks for a quotation, staff price it, and it becomes an order", async ({ browser, page }) => {
  await page.goto("/quote?product=SAMPLE-3");
  await page.getByLabel("Quantity of Sample product 3").fill("2");
  for (const [label, value] of [["Name", "Quote Tester"], ["Email", "quote@camx.test"], ["Phone", "0771234567"], ["Address (optional)", "1 Test Road"], ["City (optional)", "Colombo"]]) await field(page, label).fill(value);
  await page.getByLabel("District (optional)").selectOption("Colombo");
  await page.getByRole("button", { name: "Send request" }).click();
  await page.getByRole("link", { name: "View your request" }).click();
  await expect(page.getByText("To be priced")).toBeVisible();
  const number = new URL(page.url()).pathname.split("/").pop()!;

  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto("/admin/quotes");
  await admin.getByRole("link", { name: number }).click();
  await admin.getByLabel("Unit price (LKR)").fill("1500");
  await admin.getByLabel("Valid until").fill(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  await admin.getByRole("button", { name: "Send to customer" }).click();
  await expect(admin.getByText("Ready to accept")).toBeVisible();

  const link = /href="([^"]*\/quote\/[^"]+)"/.exec(await mailTo("quote@camx.test", "Your quotation is ready"))![1].replace(/&amp;/g, "&");
  await page.goto(link);
  await expect(page.getByText("LKR 3,000").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Accept" })).toBeHidden();
  await expect(page.locator("header.sticky")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByText("Accepted.")).toBeVisible();

  await admin.reload();
  await admin.getByRole("button", { name: "Create the order" }).click();
  await admin.getByRole("link", { name: /^ORD-/ }).click();
  await expect(admin.getByText("LKR 3,000").first()).toBeVisible();
  await admin.context().close();
});

test("a sold-out product offers an email alert", async ({ page }) => {
  await page.goto("/products?q=Sample");
  const card = page.locator("article", { hasText: "Sold out" }).first();
  await card.getByRole("link").click();
  await page.getByLabel("Email me when it is back in stock").fill("wait@camx.test");
  await page.getByRole("button", { name: "Tell me" }).click();
  await expect(page.getByText("We will email you once")).toBeVisible();
});
