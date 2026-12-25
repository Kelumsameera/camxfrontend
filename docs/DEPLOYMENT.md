# Deployment and rollback

## Before the first deployment of this version

1. Back up the production database (`mongodump`, or an Atlas snapshot).
2. The database must be a replica set (every Atlas cluster is). Checkout uses transactions.
3. New indexes are created when the backend starts. Existing records are not rewritten.

## Backend environment

Copy the names from `camx-backend/.env.example`.

| Variable | Needed for |
| --- | --- |
| `MONGO_URI`, `SECRET_KEY` (32+ characters), `NODE_ENV=production`, `CORS_ALLOWED_ORIGINS` | Starting at all |
| `GOOGLE_CLIENT_ID` | Rejecting Google tokens issued to other websites. Set this before going live |
| `TRUST_PROXY_HOPS` | Correct visitor addresses for rate limits behind a proxy. Without it all visitors share one limit |
| `STOREFRONT_KEY` | Same value on both servers, so page rendering is not rate limited |
| `EMAIL`, `GMAIL_APP_PASSWORD` | Sending email |
| `BANK_*` | Bank transfer at checkout |
| `PAYHERE_*`, `STORE_URL` | Card payments. Leave `PAYHERE_ENABLED=false` until the sandbox has been tested |

## Frontend environment

`NEXT_PUBLIC_*` values are fixed at build time, so rebuild after changing one.

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_API_BASE` | Public HTTPS address of the backend |
| `NEXT_PUBLIC_SITE_URL` | Canonical links, sitemap, feed |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in. Add the site to the client's authorised JavaScript origins |
| `NEXT_PUBLIC_CLOUDINARY_*` | Image upload in admin |
| `STOREFRONT_KEY` | Same value as the backend; never prefix it with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_ANALYTICS_ID` | Optional GA4 ID (`G-...`) |

## Order of deployment

Deploy the backend first, then the frontend: the new pages use endpoints the old backend does not have.

```bash
# backend
npm ci && npm start          # then check /health/ready
# frontend
npm ci && npm run build && npm start
```

Then check: home page, one product, sign-in, a cash on delivery test order (cancel it afterwards) and `/admin`.

## Rollback

1. Redeploy the previous frontend version, then the previous backend version.
2. The database can stay as it is: new fields and collections are ignored by the old code. The old admin does not know the statuses `confirmed`, `processing`, `packed`, `shipped`, `delivered`, `returned` and `refunded`, so finish or note those orders first.
3. Restore the backup only if data is damaged. It removes every order placed since.
