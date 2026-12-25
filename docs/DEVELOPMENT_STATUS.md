# Development status

Last updated: 25 December 2026. Covers both repositories, `camxfrontend` and `camx-backend`, on the branch `feat/production-store`.

**The shop is not production-ready yet.** The code is complete for the areas below, but no email has ever been delivered, the live hosting is switched off, and some business details are missing. See "Before going live".

What the words mean:

- **Implemented and verified**: exercised on this machine against disposable local databases, by API tests or in a real Chrome browser. Nothing has been verified in production.
- **Implemented, not verified**: the code exists, but the part named was never tried for real.
- **Confirmed by the owner**: the owner reports that it works with the real service. The automated checks here use simulated messages.

## Implemented and verified

Last run on 25 December 2026: 130 API tests, 36 unit tests and 32 browser tests pass, with the type check, lint and production build. The browser tests were run in parts, not in one uninterrupted run.

| Area | How |
| --- | --- |
| Separate databases for development, test, staging and production; no unsafe combination starts | API tests |
| Cookie sessions, CSRF protection, rotation, idle and absolute limits, device list, sign out everywhere | API and browser tests |
| Email code at registration, password reset, limits on wrong passwords and codes | API and browser tests |
| Two-step sign-in and recovery codes for staff, roles per area, asking for the password again | API and browser tests |
| Email queue: survives restarts, retries, no duplicates, admin page | API tests. Messages were written to files, not sent |
| Prices, stock and totals decided by the server; no overselling; no duplicate orders on retry | API tests with simultaneous buyers |
| Payment ledger, refund request, approval and record, partial refunds, chargebacks, duplicate and late PayHere messages | API tests with simulated PayHere messages; a cash refund in the browser |
| Content management: home page, policies, FAQ, banner, drafts, preview, schedule, history, media | API and browser tests |
| Product details: specifications and templates, condition, warranty, compatibility ("Not confirmed" unless someone confirmed it), manuals, videos | API and browser tests |
| Comparison, accessories, bought together, bundles, pre-orders, back-in-stock alerts, quotations and printable quotation | API tests; comparison, alert and quotation in the browser |
| Suppliers, purchase orders, goods received, average cost, stock value | API and browser tests |
| Stock adjustments with approval, movement history, serial numbers, barcode labels | API and browser tests |
| Tills: opening cash, sale by barcode and serial, cash and card totals, closing with difference, reports | API and browser tests |
| Branches and warehouses: stock per location, transfers with missing goods, a till per branch that sells only its own stock, reports per branch. The online shop sells the stock of all locations together | API tests, including simultaneous sales; transfer and branch sale in the browser |
| PC builder: compares socket, memory, slots, sizes and power from the specifications staff entered. A missing specification is shown as "Not confirmed" | API and browser tests with invented parts. Hidden until categories are chosen in Admin > PC builder |
| Barcode scanning in the till without clicking a field first, UPC and EAN forms, exact scans in every product search | Unit and browser tests with simulated key presses |
| Receipt (58 or 80 mm) and A4 invoice | Print view and PDF checked |
| Receipts sent straight to an ESC/POS printer, with cash drawer, cut, barcode, and Sinhala text as a picture | The bytes were checked by unit tests and in the browser with a simulated USB printer |
| Business details on invoices, alert address and return period in Admin > Settings | API and browser tests |
| Support tickets, private attachments, warranty claims, return numbers, returns with restock, waiting times, saved answers | API and browser tests |
| Returning part of an order; a warranty replacement taken from stock, which keeps the original warranty date | API tests |
| Picture and video upload to the configured Cloudinary account, and delivery of both files | One real upload of each on 25 December 2026. The product page and form were tested in the browser with a simulated answer |
| Consent for statistics and advertising separately; nothing loads before it; withdrawal | Browser, with every request to Google and Meta intercepted |
| GA4 shop events, Google Ads conversion, Meta Pixel events; one purchase per order; no personal data | Browser, by reading what would have been sent |
| Campaign attribution on orders | API and browser tests |
| Product, option, breadcrumb and shop structured data; sitemap; canonical links; product feed | Unit and browser tests |
| Layout at 375, 768, 1280 and 1920 px, and automated WCAG 2.2 A/AA rules in light and dark, on 16 shop and 24 admin pages | Browser. Automated rules do not find everything; no screen reader test was done |
| Structured logs, health addresses, configuration check | API tests |

## Implemented, not verified

| Area | What is missing |
| --- | --- |
| Google sign-in | **Confirmed by the owner.** Its code and settings were not changed; all server checks pass with self-made tokens |
| Sending email | A mail account. The full SMTP conversation was tested against a local mail server, but no message has ever reached a mailbox. `npm run check:mail` or Admin > Emails tests the account once it is set |
| PayHere payments | **Confirmed by the owner.** Unchanged; tests use simulated PayHere messages. No real payment or refund was made here |
| Refunds through PayHere | Business app keys (`PAYHERE_APP_ID`, `PAYHERE_APP_SECRET`) |
| Google and Meta tags | Real account numbers. Reports in Google and Meta were never seen |
| Merchant Center and Search Console | Submitting `/feed.xml` and `/sitemap.xml` |
| Receipt printer, cash drawer, label printer, barcode scanner | The devices. No physical device was ever connected |
| CI on GitHub | The workflows were rewritten and the same commands pass here, but GitHub has not run them: the account has a billing lock |
| Staging | Configuration, rules and an automatic check (`npm run smoke`) exist; no staging host has been set up |

## Partly implemented

| Area | Detail |
| --- | --- |
| Stock rules | A quick stock change in the inventory table and the product form is recorded but needs no approval. Only adjustments do |
| Error monitoring | JSON logs and an optional webhook. No monitoring service is connected |

## Not implemented

- WEBXPAY and other payment providers: left out on purpose.
- Scanning with a phone camera.

## Before going live

| Check | State |
| --- | --- |
| Databases isolated | Done |
| Secure sessions, two-step sign-in for staff | Done |
| Hosting | **https://camx.lk answered "402 Payment required, DEPLOYMENT_DISABLED" on 25 December 2026.** The owner has to settle the Vercel account |
| Google sign-in end to end | Confirmed by the owner |
| Email | **Waiting for a mail account** |
| Card payments | Confirmed by the owner |
| Checkout, stock, refunds, content, till | Done |
| Tests pass | Done on this machine |
| Tests run in CI | **Blocked by the GitHub billing lock** |
| Known critical vulnerabilities | None. See below |
| Production settings documented | Done: `docs/DEPLOYMENT.md`, `npm run check:env` |
| Phone number | **To confirm:** 072 240 0123 is used; the old site also showed 077 240 0123 |
| WhatsApp number | **Missing**, so the link is hidden |
| Delivery charges | **Not set.** Delivery is free until they are entered in Settings |
| Bank account | **Missing**, so bank transfer is hidden |
| Backup and rollback | Documented. **A restore has not been rehearsed with real data** |

## Performance

Measured before the additions of phase 3 and not repeated since. Production build on a development machine, sample data, simulated phone (390 px, 4x slower CPU, 1.6 Mbps, 150 ms latency), one run each. Laboratory numbers, not real visitors.

| Page | Largest contentful paint | Layout shift | Transferred |
| --- | --- | --- | --- |
| Home | 1.5 s | 0 | 428 KiB |
| Products | 1.1 s | 0 | 469 KiB |
| Product | 1.0 s | 0 | 405 KiB |

## Dependency advisories

None in either repository (`npm audit`, 25 December 2026). The seven moderate backend findings were removed: `nodemon` was replaced by Node's own `--watch`, and Google's analytics client was updated to version 7.
