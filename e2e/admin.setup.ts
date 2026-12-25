import { pathToFileURL } from "node:url";
import path from "node:path";
import { ADMIN, BACKEND, expect, field, signIn, test as setup } from "./helpers";

setup("an administrator must set up two-step verification first", async ({ page, context }) => {
  await signIn(page, "admin@camx.test");
  await expect(page).toHaveURL(/\/account\/security/);
  await page.goto("/admin");
  await expect(page, "the admin area stays closed").toHaveURL(/\/account\/security/);
  await page.getByRole("button", { name: "Set up" }).click();
  await expect(page.getByAltText("QR code for your authenticator app")).toBeVisible();
  const secret = (await page.locator("main code").innerText()).replace(/\s/g, "");
  const { totp } = await import(pathToFileURL(path.join(BACKEND, "utils/totp.js")).href);
  await field(page, "6-digit code from the app").fill(totp(secret));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("Save your recovery codes")).toBeVisible();
  await page.getByRole("button", { name: "I saved them" }).click();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);
  const cookies = await context.cookies();
  expect(cookies.find((cookie) => cookie.name === "camx_session")).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  const stored = await page.evaluate((session) => JSON.stringify({ ...localStorage, ...sessionStorage }).includes(session), cookies.find((cookie) => cookie.name === "camx_session")!.value);
  expect(stored, "no login token in browser storage").toBe(false);
  await context.storageState({ path: ADMIN });
});
