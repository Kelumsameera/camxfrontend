import { ADMIN, api, expect, field, mailTo, signIn, test } from "./helpers";

test.describe.configure({ mode: "serial" });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("a guest's warranty claim is answered and finished", async ({ page, browser }) => {
  const email = `guest.${Date.now()}@camx.test`;
  await page.goto("/support?type=warranty");
  await field(page, "Serial number").fill("GUEST-SN-1");
  await field(page, "Name").fill("Guest Sample");
  await field(page, "Email").fill(email);
  await field(page, "Message").fill("The camera no longer turns on.");
  await page.locator('input[type="file"]').setInputFiles({ name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  await expect(page.getByText("bad.txt is not a JPG")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "camera.png", mimeType: "image/png", buffer: PNG });
  await page.getByRole("button", { name: "Send request" }).click();
  await page.waitForURL(/\/support\/T-.*key=/);
  await expect(page.getByText("We will check it")).toBeVisible();
  const picture = page.getByRole("img", { name: "camera.png" });
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);

  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto("/admin/support");
  await admin.getByRole("row", { name: new RegExp(email) }).getByRole("link").click();
  await expect(admin.getByText("Not on record")).toBeVisible();
  await admin.getByRole("textbox", { name: "Answer" }).fill("Check the box label first");
  await admin.getByLabel(/^Internal note/).check();
  await admin.getByRole("button", { name: "Save note" }).click();
  await expect(admin.getByText(/internal note$/)).toBeVisible();
  const step = async (label: string, note = "", resolution = "") => {
    await admin.getByLabel("Next step").selectOption({ label });
    if (resolution) await admin.getByLabel("How was it solved?").selectOption({ label: resolution });
    if (note) await admin.locator("form textarea").last().fill(note);
    await admin.getByRole("button", { name: "Save step" }).click();
  };
  await step("Accept the claim", "Please bring it to the shop.");
  await expect(admin.getByText(/^RMA-/)).toBeVisible();
  await step("The item arrived");
  await expect(admin.getByText("Item received", { exact: true })).toBeVisible();
  await step("Finish", "", "Repaired");
  await expect(admin.getByText("Finished", { exact: true })).toBeVisible();
  await admin.context().close();

  // The link in the customer's own email opens the claim, without the staff note.
  const link = /href="([^"]*\/support\/T-[^"]*)"/.exec(await mailTo(email, "RMA-"))![1].replaceAll("&amp;", "&");
  await page.goto(link);
  await expect(page.getByText("Please bring it to the shop.")).toBeVisible();
  await expect(page.getByText("Repaired")).toBeVisible();
  await expect(page.getByText("Check the box label first")).toHaveCount(0);
  await page.goto(link.split("?")[0]);
  await expect(page.getByRole("heading", { name: "Request not found" })).toBeVisible();
});

test("a delivered order is returned and refunded", async ({ page, browser }) => {
  await signIn(page, "shopper@camx.test");
  await expect(page).toHaveURL(/\/account$/);
  const placed = await api<{ order: { orderId: string; total: number } }>(page, "POST", "/api/orders/checkout", { name: "Shopper Sample", email: "shopper@camx.test", phone: "0710000000", address: "1 Sample Road", city: "Colombo", district: "Colombo", items: [{ productId: "SAMPLE-8", quantity: 1 }], paymentMethod: "COD" }, { "Idempotency-Key": crypto.randomUUID(), "X-Checkout-Session": crypto.randomUUID() });
  const { orderId } = placed.order;
  const admin = await (await browser.newContext({ storageState: ADMIN })).newPage();
  await admin.goto(`/admin/orders/${orderId}`);
  for (const status of ["confirmed", "processing", "shipped", "delivered"]) await api(admin, "PUT", `/api/orders/${orderId}`, { status });
  await api(admin, "PATCH", `/api/orders/${orderId}/payment/collect`, { verifiedAmount: placed.order.total, reason: "Collected by courier" });

  await page.goto(`/orders/${orderId}`);
  await page.getByRole("button", { name: "Request a return" }).click();
  await page.getByLabel("Why are you returning it?").selectOption({ label: "It arrived damaged" });
  await page.getByLabel("Tell us more").fill("The box was crushed");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("button", { name: "Request a return" })).toBeHidden();
  await page.goto("/support");
  await page.getByRole("link", { name: /^Return of order/ }).click();
  await expect(page.getByText("Being checked")).toBeVisible();

  await admin.goto(`/admin/support?q=${orderId}`);
  await admin.getByRole("link", { name: /^Return of order/ }).click();
  await admin.getByLabel("Next step").selectOption({ label: "Accept the claim" });
  await admin.getByLabel("How the customer sends it back").fill("Post it to our shop.");
  await admin.getByRole("button", { name: "Save step" }).click();
  await expect(admin.getByText(/^RMA-/)).toBeVisible();
  await admin.getByLabel("Next step").selectOption({ label: "The item arrived" });
  await admin.getByLabel("Put the items back in stock").check();
  await admin.getByRole("button", { name: "Save step" }).click();
  await expect(admin.getByText("Item received", { exact: true })).toBeVisible();

  admin.on("dialog", (dialog) => dialog.accept());
  await admin.goto(`/admin/orders/${orderId}`);
  await admin.getByRole("button", { name: "Request refund" }).click();
  await admin.getByRole("dialog").getByLabel("Reason").fill("Returned damaged");
  await admin.getByRole("dialog").getByRole("button", { name: "Request refund" }).click();
  await admin.getByRole("button", { name: "Approve", exact: true }).click();
  await admin.getByRole("button", { name: "Record as sent" }).click();
  await admin.getByLabel("Bank, PayHere or receipt reference").fill("TEST-REF-1");
  await admin.getByRole("button", { name: "Record refund" }).click();
  await expect(admin.getByText(/^Returned so far/)).toBeVisible();
  await admin.context().close();
  await page.goto(`/orders/${orderId}`);
  await expect(page.getByText("Refunded").first()).toBeVisible();
});
