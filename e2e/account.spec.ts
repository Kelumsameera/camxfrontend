import { addToCart, expect, field, mailTo, PASSWORD, signIn, test } from "./helpers";

const email = `new.${Date.now()}@camx.test`;

test("register with an email code, keep the guest cart, manage devices and sign out", async ({ page, browser }) => {
  await addToCart(page, "SAMPLE-1");
  await page.goto("/register");
  await field(page, "First name").fill("Nimal");
  await field(page, "Last name").fill("Sample");
  await field(page, "Email").fill(email);
  await page.locator("#password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  const code = /\b(\d{6})\b/.exec((await mailTo(email, "code")).replace(/<style[\s\S]*?<\/style>|#[0-9a-f]{6}/gi, "").replace(/<[^>]+>/g, " "))![1];
  await field(page, "6-digit code").fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await field(page, "6-digit code").fill(code);
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL(/\/account$/);
  // The cart now belongs to the account, so another device shows it.
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.CAMX_BAG_MERGED))).toBe(true);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await expect(other).toHaveURL(/\/account$/);
  await other.goto("/cart");
  await expect(other.locator("main").getByText("Sample product 1").first()).toBeVisible();

  await page.goto("/account/security");
  await expect(page.getByText("This device")).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).last().click();
  await other.goto("/orders");
  await expect(other, "a revoked device is signed out").toHaveURL(/\/login/);
  await other.context().close();

  await page.goto("/account");
  await page.locator("main").getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => localStorage.CAMX_CART ?? null)).toBeNull();
});

test("changing the password ends other sessions", async ({ page, browser }) => {
  await signIn(page, "buyer@camx.test");
  await expect(page).toHaveURL(/\/account$/);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, "buyer@camx.test");
  await expect(other).toHaveURL(/\/account$/);
  await page.goto("/account/security");
  await field(page, "Current password").fill(PASSWORD);
  await field(page, "New password").fill("E2e-Local-Only-2");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await other.goto("/orders");
  await expect(other).toHaveURL(/\/login/);
  await page.goto("/orders");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/orders/);
  await other.context().close();
});

test("a customer cannot open the admin area", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await signIn(page, "cashier@camx.test");
  await expect(page).toHaveURL(/\/account\/security/);
});

test("Google sign-in stays hidden until it is configured", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("main form")).toBeVisible();
  await expect(page.locator('script[src*="accounts.google.com"]')).toHaveCount(0);
});
