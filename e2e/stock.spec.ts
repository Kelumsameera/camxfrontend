import { ADMIN, expect, test } from "./helpers";

test.use({ storageState: ADMIN });
test.describe.configure({ mode: "serial" });

test("goods with serial numbers are bought, received and labelled", async ({ page }) => {
  await page.goto("/admin/products/SAMPLE-6");
  await page.getByLabel("Record serial numbers when receiving and selling").check();
  await page.getByLabel("Warranty (months)").fill("12");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForURL("**/admin/products");

  await page.goto("/admin/purchasing");
  await page.getByRole("button", { name: "Suppliers" }).click();
  await page.getByRole("button", { name: "Add a supplier" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test supplier");
  await page.getByRole("button", { name: "Save supplier" }).click();
  await expect(page.getByRole("cell", { name: "Test supplier" })).toBeVisible();
  await page.getByRole("button", { name: "Purchase orders" }).click();
  await page.getByRole("button", { name: "New purchase order" }).click();
  await page.getByLabel("Supplier").selectOption({ label: "Test supplier" });
  await page.getByLabel("Search products to add").fill("product 6");
  await page.getByRole("button", { name: "Add Sample product 6" }).click();
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Unit cost (LKR)").fill("3000");
  await page.getByRole("button", { name: "Save purchase order" }).click();
  await page.waitForURL("**/admin/purchasing/PO-*");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Mark as ordered" }).click();
  await page.getByLabel(/^Serial numbers/).fill("E2E-1\nE2E-2");
  await page.getByRole("button", { name: "Add to stock" }).click();
  await expect(page.getByText("E2E-1, E2E-2")).toBeVisible();

  await page.goto("/admin/inventory/labels");
  await page.getByLabel("Search products to add").fill("product 6");
  await page.getByRole("button", { name: "Add Sample product 6" }).click();
  await page.getByLabel("Labels").fill("3");
  await expect(page.getByRole("img", { name: /^Barcode 2000/ })).toHaveCount(3);
});

test("a till is opened, sells by barcode and serial, prints and is reconciled", async ({ page }) => {
  await page.goto("/admin/pos");
  await page.getByLabel("Cash in the drawer (LKR)").fill("1000");
  await page.getByRole("button", { name: "Open till" }).click();
  const scan = page.getByLabel("Search or scan");
  await expect(page.getByRole("button", { name: /^Sample product 6/ })).toBeVisible();
  await scan.fill("200000000006");
  await scan.press("Enter");
  await page.getByLabel("Cash received").fill("20000");
  await page.getByRole("button", { name: /^Take cash/ }).click();
  await expect(page.getByText("Scan 1 serial number for Sample product 6")).toBeVisible();
  await page.getByLabel(/^Serial numbers/).fill("E2E-1");
  await page.getByRole("button", { name: /^Take cash/ }).click();
  await expect(page.getByRole("heading", { name: "Sale complete" })).toBeVisible();
  const receipt = page.getByRole("article", { name: "Receipt" });
  await expect(receipt).toContainText("S/N E2E-1");
  await expect(receipt).toContainText("Warranty 12 months");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "New sale" })).toBeHidden();
  expect(Math.round((await receipt.boundingBox())!.width)).toBe(Math.round((72 / 25.4) * 96));
  await page.pdf({ path: ".e2e/receipt.pdf", preferCSSPageSize: true, printBackground: true }).catch(() => null);
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "New sale" }).click();

  await page.getByRole("button", { name: "Till", exact: true }).click();
  await expect(page.getByText("LKR 13,500")).toBeVisible(); // 1,000 in the drawer and 12,500 sold
  await page.getByLabel("Cash counted (LKR)").fill("13400");
  await page.getByRole("button", { name: "Close till" }).click();
  await expect(page.getByText("LKR -100")).toBeVisible();

  await page.goto("/admin/inventory/serials");
  await page.getByLabel(/^Serial number, order/).fill("e2e-1");
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("link", { name: /^ORD-/ }).click();
  await page.getByRole("link", { name: "Invoice" }).click();
  await expect(page.getByRole("article", { name: "Invoice" })).toContainText("Serial: E2E-1");
  await page.pdf({ path: ".e2e/invoice.pdf", preferCSSPageSize: true }).catch(() => null);
  await page.goto("/admin/pos/report");
  await expect(page.getByText("from 1 sale, after refunds")).toBeVisible();
});

test("an adjustment is requested and approved", async ({ page }) => {
  await page.goto("/admin/inventory/adjustments");
  await page.getByRole("button", { name: "New adjustment" }).click();
  await page.getByLabel("Search for the product").fill("product 7");
  await page.getByRole("button", { name: "Add Sample product 7" }).click();
  await page.getByLabel("How many to remove").fill("2");
  await page.getByLabel("Reason").fill("Box crushed");
  await page.getByRole("button", { name: "Send for approval" }).click();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("Nothing here.")).toBeVisible();
  await page.goto("/admin/inventory");
  await expect(page.getByLabel("Stock of Sample product 7", { exact: true })).toHaveValue("10");
});
