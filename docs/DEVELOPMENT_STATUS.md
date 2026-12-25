# Development status

Last updated: 25 December 2026. Covers both repositories, `camxfrontend` and `camx-backend`, on the branch `feat/production-store`.

**The shop is not production-ready yet.** The code is complete for the areas below, but email, Google sign-in, PayHere and the hosting itself have never been tried with the real services, and some business details are missing. See "Before going live".

What the words mean:

- **Implemented and verified**: exercised on this machine against disposable local databases, by API tests or in a real Chrome browser. Nothing has been verified in production.
- **Implemented, not verified**: the code exists, but the part named was never tried for real.

## Implemented and verified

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
| Receipt (58 or 80 mm) and A4 invoice | Print view and PDF checked |
| Support tickets, private attachments, warranty claims, return numbers, returns with restock | API and browser tests |
| Consent for statistics and advertising separately; nothing loads before it; withdrawal | Browser, with every request to Google and Meta intercepted |
| GA4 shop events, Google Ads conversion, Meta Pixel events; one purchase per order; no personal data | Browser, by reading what would have been sent |
| Campaign attribution on orders | API and browser tests |
| Product, option, breadcrumb and shop structured data; sitemap; canonical links; product feed | Unit and browser tests |
| Layout at 375, 768, 1280 and 1920 px, and automated WCAG 2.2 A/AA rules in light and dark, on 16 shop and 20 admin pages | Browser. Automated rules do not find everything; no screen reader test was done |
| Structured logs, health addresses, configuration check | API tests |

## Implemented, not verified

| Area | What is missing |
| --- | --- |
| Google sign-in | `GOOGLE_CLIENT_ID`, and a person who completes Google's window. All server checks are tested with self-made tokens |
| Sending email | A mail account. No message has ever been delivered |
| PayHere payments and refunds | Sandbox credentials and a public callback address |
| Google and Meta tags | Real account numbers. Reports in Google and Meta were never seen |
| Merchant Center and Search Console | Submitting `/feed.xml` and `/sitemap.xml` |
| Receipt printer, label printer, barcode scanner | The devices. A scanner that types like a keyboard is expected to work |
| Picture upload to Cloudinary | Not tried in this version |
| CI on GitHub | The workflows were rewritten and the same commands pass here, but GitHub has not run them: the account has a billing lock |
| Staging | Configuration and rules exist; no staging host has been set up |

## Partly implemented

| Area | Detail |
| --- | --- |
| Stock rules | A quick stock change in the inventory table and the product form is recorded but needs no approval. Only adjustments do |
| Error monitoring | JSON logs and an optional webhook. No monitoring service is connected |

## Not implemented

- Stock per branch or warehouse. The shop has one stock figure per product.
- PC builder. The catalogue has no computer parts.
- WEBXPAY.

## Before going live

| Check | State |
| --- | --- |
| Databases isolated | Done |
| Secure sessions, two-step sign-in for staff | Done |
| Google sign-in end to end | **Waiting for the client ID and one manual sign-in** |
| Email | **Waiting for a mail account** |
| Card payments | **Waiting for PayHere sandbox credentials.** Can stay off |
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

Production build on a development machine, sample data, simulated phone (390 px, 4x slower CPU, 1.6 Mbps, 150 ms latency), one run each. Laboratory numbers, not real visitors.

| Page | Largest contentful paint | Layout shift | Transferred |
| --- | --- | --- | --- |
| Home | 1.5 s | 0 | 428 KiB |
| Products | 1.1 s | 0 | 469 KiB |
| Product | 1.0 s | 0 | 405 KiB |

## Dependency advisories

Frontend: none. Backend: 7 moderate findings from two packages, `glob` and `minimatch`. They come in through `nodemon` (development only) and Google's analytics client, and neither handles anything a visitor sends. The offered fix is a breaking change.
