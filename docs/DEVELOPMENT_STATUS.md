# Development status

Last updated: 25 December 2026. Covers both repositories: `camxfrontend` and `camx-backend`.

"Verified" means it was exercised against a disposable local database, by the backend integration tests or in a real Chrome browser. Nothing here has been verified in production.

## Implemented and verified

| Area | How it was verified |
| --- | --- |
| Registration, sign-in, password change, account deletion, saved addresses | Browser and integration tests (account deletion: tests only) |
| Role checks on admin API and pages | Integration tests; a customer opening `/admin` is sent away |
| Catalogue: options, SKU, barcode, cost price, drafts, tags, gallery, specifications | Integration tests; option editing and purchase in the browser |
| Search suggestions, sorting, filters in the URL, mobile filter drawer | Browser at phone width |
| Cart, wishlist, sync to the account across sign-ins | Browser and integration tests |
| Cash on delivery and bank transfer checkout, coupons, delivery charges | Browser and integration tests |
| No overselling, no duplicate orders on retry, server-side prices | Integration tests with concurrent buyers |
| Order lifecycle, cancellation, return, refund record, restock | Integration tests; status changes and customer cancellation in the browser |
| Guest order tracking that does not reveal other people's orders | Browser and integration tests |
| Admin: order status, bank transfer approval, product options, CSV import, reviews, coupon creation, settings, till sale | Used in the browser |
| Admin: dashboard, customers, categories, inventory, messages, newsletter, activity, analytics chart | Opened and checked in the browser; editing on these pages was not tried there |
| Announcement and delivery rates managed from admin settings | Browser; the store shows changes within about a minute |
| Review moderation (guest reviews wait for approval) | Browser and integration tests |
| Contact form, newsletter sign-up | Browser |
| Analytics consent: nothing loads before "Accept", no personal data in events | Browser, with requests to Google blocked |
| SEO: titles, canonical links, Product and breadcrumb structured data, sitemap, robots, real 404 status, product feed | HTTP output inspected |
| Layout at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px, light and dark | 40 page addresses checked for sideways scrolling |
| Automated WCAG 2.2 A/AA rules (axe) at 375 and 1440 px, light and dark | No violations. Automated rules do not cover everything; no screen reader test was done |

## Implemented, not verified

| Area | What is missing |
| --- | --- |
| Google sign-in | A person has to complete the Google window. Server-side token checks are covered by tests |
| Emails (order updates, verification code, password reset, low stock) | `EMAIL` and `GMAIL_APP_PASSWORD` are not set, so no email has ever been sent |
| PayHere card payments | Off by default. Tested only with simulated signed callbacks; needs sandbox credentials and a public notify address |
| Till receipt on a real receipt printer | Only viewed on screen |
| CI workflow with MongoDB | Not run on GitHub yet |

## Partly implemented

| Area | Detail |
| --- | --- |
| Home page content management | Announcement, promotion, contact details and social links are editable. The hero is still in code |
| Email delivery | Three attempts in memory. A server restart loses emails that are waiting |
| Refunds | Recorded with a note and restock. The money has to be returned by hand |
| Merchant feed | `/feed.xml` is produced but has not been submitted to Google Merchant Center |

## Not implemented

- Sessions in HttpOnly cookies. The token is in `localStorage` with a 24 hour life; password change and reset revoke it.
- Two-step sign-in for admins.
- Product videos.
- WEBXPAY.
- Google Ads and Meta Pixel tags.

## Decisions needed from the owner

1. Phone number: the old site showed both 072 240 0123 and 077 240 0123. 072 is used.
2. Delivery charges: none are set, so delivery is free until they are entered in Settings.
3. Real bank account details, without which bank transfer stays hidden.

## Performance

Production build on a development machine, simulated phone (390 px, 4x slower CPU, 1.6 Mbps, 150 ms latency), one run each. These are laboratory numbers, not real visitors.

| Page | Largest contentful paint | Layout shift | Transferred |
| --- | --- | --- | --- |
| Home | 1.7 s | 0 | 519 KiB |
| Products | 1.1 s | 0 | 527 KiB |
| Product | 1.0 s | 0 | 457 KiB |

## Known dependency advisories

`npm audit` reports 2 moderate findings in the frontend and 7 in the backend, all in build or optional packages. The only fixes offered are breaking downgrades.
