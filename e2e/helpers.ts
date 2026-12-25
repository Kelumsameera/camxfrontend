import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export const BACKEND = path.resolve(process.env.CAMX_BACKEND_DIR || "../camx-backend");
export const PASSWORD = "E2e-Local-Only-1";
export const ADMIN = ".e2e/admin.json";
export const API = "http://localhost:5100";
export const field = (page: Page, label: string | RegExp) => page.locator("main").getByLabel(label);

// Every test also fails on a script error or on anything the Content-Security-Policy had to block.
export const test = base.extend<{ watch: void }>({
  watch: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => { if (/content security policy|hydrat/i.test(message.text())) problems.push(message.text()); });
    await page.route("https://placehold.co/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#ccd"/></svg>' }));
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await field(page, "Email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("main form").getByRole("button", { name: "Sign in" }).click();
}

// In development the API writes messages to files instead of sending them.
export async function mailTo(address: string, contains: string): Promise<string> {
  const folder = path.join(BACKEND, ".mail");
  for (let attempt = 0; attempt < 60; attempt += 1) {
    for (const name of (await readdir(folder).catch(() => [])).sort().reverse().slice(0, 40)) {
      const html = await readFile(path.join(folder, name), "utf8");
      if (html.startsWith(`<!-- To: ${address} `) && html.includes(contains)) return html;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No message to ${address} containing "${contains}"`);
}
export async function addToCart(page: Page, productId: string) {
  await page.goto(`/products/${productId}`);
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.CAMX_CART || "[]").length)).toBeGreaterThan(0);
}
// Calls the API the way the site does, with the page's own session and CSRF token.
export function api<T>(page: Page, method: string, url: string, data?: object, headers: Record<string, string> = {}): Promise<T> {
  return page.evaluate(async ([method, url, data, headers]) => {
    const token = document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] || "";
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": decodeURIComponent(token), ...headers }, body: data && JSON.stringify(data) });
    const body = await response.json();
    if (!response.ok) throw new Error(`${response.status} ${JSON.stringify(body)}`);
    return body;
  }, [method, url, data, headers] as const);
}
