import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Runs the production build against its own local API and database (camx_e2e_dev), which is emptied and
// filled with sample data on every run. Needs `npm run build` first and a local MongoDB replica set.
const BACKEND = path.resolve(process.env.CAMX_BACKEND_DIR || "../camx-backend");
const [API, SITE] = ["http://localhost:5100", "http://localhost:3100"];
const channel = process.env.E2E_CHANNEL || undefined; // "chrome" uses the installed browser.

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./.e2e/results",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // Files run side by side; the tests inside one file share their data.
  workers: 3,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { outputFolder: ".e2e/report", open: "never" }]] : "list",
  use: { baseURL: SITE, channel, actionTimeout: 10_000, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    { name: "desktop", testIgnore: /(\.setup|layout\.spec|marketing\.spec)\.ts/, dependencies: ["setup"], use: { ...devices["Desktop Chrome"], channel } },
    { name: "layout", testMatch: /layout\.spec\.ts/, fullyParallel: true, dependencies: ["setup"], use: { ...devices["Desktop Chrome"], channel } },
    // Switches tracking tags on for the whole shop, so it runs after everything else.
    { name: "tags", testMatch: /marketing\.spec\.ts/, dependencies: process.env.E2E_ALONE ? ["setup"] : ["setup", "desktop", "layout"], use: { ...devices["Desktop Chrome"], channel } },
  ],
  webServer: [
    { name: "api", command: "node scripts/seed.mjs --reset && node index.js", cwd: BACKEND, url: `${API}/health/ready`, reuseExistingServer: false, timeout: 60_000,
      env: { APP_ENV: "development", NODE_ENV: "development", PORT: "5100", DEV_MONGO_URI: process.env.E2E_MONGO_URI || "mongodb://127.0.0.1:27018/camx_e2e_dev?replicaSet=rs0", DEV_SEED_PASSWORD: "E2e-Local-Only-1", SECRET_KEY: "e2e-only-secret-key-0123456789-abcdefgh", ADMIN_MFA_REQUIRED: "true", SMTP_HOST: "", MAIL_DISABLED: "false", STORE_URL: SITE, CORS_ALLOWED_ORIGINS: SITE, STOREFRONT_KEY: "e2e-storefront-key", GOOGLE_CLIENT_ID: "",
        BANK_NAME: "Sample Bank", BANK_ACCOUNT_NAME: "Sample Account", BANK_ACCOUNT_NUMBER: "00000000", BANK_BRANCH: "Sample Branch",
        PAYHERE_ENABLED: "true", PAYHERE_SANDBOX: "true", PAYHERE_MERCHANT_ID: "E2E", PAYHERE_MERCHANT_SECRET: "e2e-secret", PAYHERE_NOTIFY_URL: `${API}/api/payments/payhere/notify`, PAYHERE_APP_ID: "", PAYHERE_APP_SECRET: "" } },
    { name: "site", command: "npx next start -p 3100", url: SITE, reuseExistingServer: false, timeout: 60_000, env: { API_BASE_URL: API, STOREFRONT_KEY: "e2e-storefront-key" } },
  ],
});
