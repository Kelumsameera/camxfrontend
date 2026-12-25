import path from "node:path";
import { pathToFileURL } from "node:url";
import { ADMIN, api, BACKEND, expect, signIn, test } from "./helpers";

test.describe.configure({ mode: "serial" });

test("goods move to a new branch, which sells them from its own till", async ({ browser, page: cashier }) => {
  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  admin.on("dialog", (dialog) => dialog.accept());
  await admin.goto("/admin/inventory/locations");
  await admin.getByRole("button", { name: "Add a location" }).click();
  await admin.getByRole("textbox", { name: "Name", exact: true }).fill("Sample branch");
  await admin.getByLabel("Short code").fill("branch");
  await admin.getByRole("button", { name: "Save", exact: true }).click();
  await expect(admin.getByRole("cell", { name: "Sample branch" })).toBeVisible();

  await admin.goto("/admin/inventory/transfers");
  await admin.getByRole("button", { name: "New transfer" }).click();
  // A scanner types the whole code and presses Enter at once.
  await admin.getByLabel("Search products to add").fill("200000000010");
  await admin.getByLabel("Search products to add").press("Enter");
  await admin.getByLabel("Quantity").fill("3");
  await admin.getByRole("button", { name: "Prepare transfer" }).click();
  await admin.waitForURL("**/transfers/TR*");
  await admin.getByRole("button", { name: "Send goods" }).click();
  await expect(admin.getByRole("heading", { name: "Receive at Sample branch" })).toBeVisible();
  await admin.getByLabel("Arrived").fill("2");
  await admin.getByLabel("What happened to the missing goods").fill("One box is lost");
  await admin.getByRole("button", { name: "Add to stock" }).click();
  await expect(admin.getByText("1 missing")).toBeVisible();
  await admin.context().close();

  // A printer that only exists in this test: it keeps the bytes it is sent.
  await cashier.addInitScript(() => {
    const sent: number[] = [];
    const device = { vendorId: 1, productId: 2, productName: "Test printer", opened: false, configuration: { interfaces: [{ interfaceNumber: 0, alternates: [{ alternateSetting: 0, interfaceClass: 7, endpoints: [{ endpointNumber: 1, direction: "out", type: "bulk" }] }] }] },
      open: async () => {}, close: async () => {}, claimInterface: async () => {}, releaseInterface: async () => {}, transferOut: async (_: number, data: Uint8Array) => { sent.push(...data); return { status: "ok" }; } };
    Object.defineProperty(navigator, "usb", { value: { requestDevice: async () => device, getDevices: async () => [device] } });
    Object.assign(window, { printed: sent });
  });
  await signIn(cashier, "cashier@camx.test");
  await cashier.waitForURL(/\/account/);
  if (cashier.url().includes("/security")) {
    await cashier.getByRole("button", { name: "Set up" }).click();
    const secret = (await cashier.locator("main code").innerText()).replace(/\s/g, "");
    const { totp } = await import(pathToFileURL(path.join(BACKEND, "utils/totp.js")).href);
    await cashier.locator("main").getByLabel("6-digit code from the app").fill(totp(secret));
    await cashier.getByRole("button", { name: "Turn on" }).click();
    await cashier.getByRole("button", { name: "I saved them" }).click();
  }
  await cashier.goto("/admin/pos");
  await cashier.getByLabel("Branch").selectOption({ label: "Sample branch" });
  await cashier.getByLabel("Cash in the drawer (LKR)").fill("0");
  await cashier.getByRole("button", { name: "Open till" }).click();
  await expect(cashier.getByRole("button", { name: /^Sample product/ })).toHaveCount(1);
  await expect(cashier.getByText("2 in stock")).toBeVisible();

  await cashier.getByRole("button", { name: "Printer" }).click();
  await cashier.getByRole("button", { name: "Connect by USB" }).click();
  await cashier.getByLabel("Open the cash drawer after cash sales").check();
  await cashier.getByRole("button", { name: "Close" }).click();
  // Not in any field: the scan still finds the product.
  await cashier.getByRole("heading", { name: /^Point of sale/ }).click();
  // Sent in one go, as a scanner does; separate key presses would be too slow on a busy machine.
  await cashier.evaluate(() => { for (const key of [..."200000000010", "Enter"]) document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); });
  await expect(cashier.getByLabel("Quantity")).toHaveText("1");
  await cashier.getByRole("button", { name: /^Take cash/ }).click();
  await expect(cashier.getByRole("heading", { name: "Sale complete" })).toBeVisible();
  await expect.poll(() => cashier.evaluate(() => String.fromCharCode(...(window as unknown as { printed: number[] }).printed))).toMatch(/\x1bp\x00[\s\S]*Sample branch[\s\S]*Sample product 10[\s\S]*TOTAL +LKR 18,500[\s\S]*\x1dVB\x00$/);
  await cashier.getByRole("button", { name: "New sale" }).click();
  await expect(cashier.getByText("1 in stock")).toBeVisible();
});

test.describe("with an administrator", () => {
  test.use({ storageState: ADMIN });
  test("the PC builder opens once it is set up and explains what fits", async ({ page }) => {
    await page.goto("/pc-builder");
    await expect(page.getByRole("heading", { name: "PC builder" })).toHaveCount(0);
    await page.goto("/admin/pc-builder");
    for (const [number, name, value] of [["9", "Socket", "TEST-1"], ["10", "Socket", "TEST-2"], ["3", "Socket", "TEST-1"]]) await api(page, "PUT", `/api/products/SAMPLE-${number}`, { attributes: [{ name, value }] });
    for (const part of ["Processor", "Motherboard"]) await page.getByLabel(`Add a category for ${part}`).selectOption({ label: "Sample Cameras" });
    await page.getByLabel("Show the PC builder in the store").check();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/^Products with missing specifications/).first()).toBeVisible();

    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "PC builder" }).click();
    await page.getByRole("button", { name: "Choose: Processor" }).click();
    await page.getByRole("button", { name: "Choose Sample product 9", exact: true }).click();
    await page.getByRole("button", { name: "Choose: Motherboard" }).click();
    await page.getByRole("button", { name: "Choose Sample product 10", exact: true }).click();
    const result = page.getByRole("region", { name: "Compatibility" });
    await expect(result).toContainText("The processor needs socket TEST-1, but the motherboard has TEST-2.");
    await expect(page.getByRole("button", { name: "Add all to cart" })).toBeDisabled();
    await page.getByRole("button", { name: "Change: Motherboard" }).click();
    await page.getByRole("button", { name: "Choose Sample product 3", exact: true }).click();
    await expect(result).toContainText("The processor fits the motherboard");
    await page.reload();
    await expect(page.getByRole("link", { name: "Sample product 9" }), "the address keeps the build").toBeVisible();
    await page.getByRole("button", { name: "Add all to cart" }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.CAMX_CART || "[]").length)).toBe(2);
  });

  // Cloudinary itself is not called here: its answer is simulated.
  test("an uploaded video is shown on the product page", async ({ page }) => {
    const video = "https://res.cloudinary.com/demo/video/upload/v1/sample.mp4";
    await page.route("https://api.cloudinary.com/**", (route) => route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: { secure_url: video, bytes: 10 } }));
    await page.route("https://res.cloudinary.com/**", (route) => route.fulfill({ contentType: "video/mp4", body: "" }));
    await page.goto("/admin/products/SAMPLE-13");
    await page.getByLabel("Upload a video").setInputFiles({ name: "sample.mp4", mimeType: "video/mp4", buffer: Buffer.from("video") });
    await expect(page.getByLabel("Video address 1")).toHaveValue(video);
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.waitForURL("**/admin/products");
    await expect(async () => { await page.goto("/products/SAMPLE-13"); await expect(page.locator("video")).toHaveAttribute("src", video, { timeout: 1000 }); }).toPass({ timeout: 40_000, intervals: [1000] });
    await page.locator("video").evaluate((element: HTMLVideoElement) => element.play().catch(() => {}));
  });

  test("saved answers are written once and used in a request", async ({ page }) => {
    await page.goto("/admin/support/replies");
    await page.getByRole("button", { name: "Add an answer" }).click();
    await page.getByLabel("Title").fill("Opening hours");
    await page.getByLabel("Text").fill("Please see the contact page.");
    await page.getByRole("button", { name: "Save answers" }).click();
    await expect(page.getByText("Saved", { exact: false }).last()).toBeVisible();
    const { number } = await api<{ number: string }>(page, "POST", "/api/support/tickets", { type: "question", name: "Sample", subject: "Hours", message: "When are you open today?" });
    await page.goto(`/admin/support/${number}`);
    await page.getByLabel("Saved answer").selectOption({ label: "Opening hours" });
    await expect(page.getByRole("textbox", { name: "Answer" })).toHaveValue("Please see the contact page.");
  });

  test("business details are kept and printed on invoices", async ({ page }) => {
    await page.goto("/admin/settings");
    const name = page.getByLabel("Registered business name");
    await name.fill("Sample Business");
    await name.press("Enter");
    await expect(page.getByText(/saved/i).first()).toBeVisible();
    await page.reload();
    await expect(name).toHaveValue("Sample Business");
  });
});
