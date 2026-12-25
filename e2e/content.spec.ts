import { ADMIN, expect, test } from "./helpers";

test.use({ storageState: ADMIN });
test.describe.configure({ mode: "serial" });

test("home page: draft, preview, publish, roll back", async ({ page, browser }) => {
  const visitor = await (await browser.newContext()).newPage();
  const heading = async () => { await visitor.goto("/"); return visitor.getByRole("heading", { level: 1 }).innerText(); };
  const publish = async (text: string) => {
    await page.goto("/admin/content/home");
    await page.locator("summary", { hasText: "Hero banner" }).click();
    const slide = page.locator("summary").nth(1);
    await slide.click();
    await page.getByRole("textbox", { name: "Headline" }).fill(text);
  };
  await publish("First published headline");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Version 1")).toBeVisible();
  await expect.poll(heading).toBe("First published headline");

  await publish("Second headline");
  const [preview] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Preview" }).click()]);
  await expect(preview.getByRole("heading", { level: 1 })).toHaveText("Second headline");
  await expect(preview.getByText("You are previewing drafts")).toBeVisible();
  expect(await heading(), "visitors do not see a draft").toBe("First published headline");
  await preview.getByRole("button", { name: "Leave preview" }).click();
  await expect(preview.getByRole("heading", { level: 1 })).toHaveText("First published headline");
  await preview.close();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Version 2")).toBeVisible();
  await expect.poll(heading).toBe("Second headline");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Go back to this version" }).first().click();
  await expect(page.getByText("Version 3")).toBeVisible();
  await expect.poll(heading).toBe("First published headline");
  await visitor.context().close();
});

test("policy text is formatted, sanitised and live after publishing", async ({ page }) => {
  await page.goto("/admin/content/refund-policy");
  await page.locator("summary").first().click();
  const box = page.getByRole("textbox", { name: "Text" }).first();
  await box.evaluate((element) => { element.innerHTML = '<p>Changed by <strong>test</strong></p><img src="x" onerror="window.hacked=1">'; element.dispatchEvent(new InputEvent("input", { bubbles: true })); });
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Version 1")).toBeVisible();
  await expect.poll(async () => { await page.goto("/refund-policy"); return page.locator("main strong").count(); }).toBeGreaterThan(0);
  expect(await page.locator("[onerror]").count()).toBe(0);
});

test("a preview pass cannot be guessed", async ({ request }) => {
  expect((await request.post("/preview", { form: { token: "9999999999999.0000", path: "/" }, maxRedirects: 0 })).status()).toBe(403);
  expect((await request.post("/preview/refresh")).status()).toBe(403);
});
