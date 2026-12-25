# Deployment, staging and rollback

Nothing in this repository deploys by itself. Every step below needs the owner's go-ahead.

## Before the first release of this version

1. Back up the production database and prove the backup restores: `camx-backend/docs/DATABASE.md`.
2. The database must be a replica set (every Atlas cluster is). Checkout uses transactions.
3. **Set `NODE_ENV=production` on the backend host.** Without it the server looks for a local database and stops.
4. Use new secrets for this release: a new database password, a new random `SECRET_KEY` (32 or more characters) and new keys for connected services. Switch the old ones off.
5. Preview and then create the new indexes: `npm run db:migrate -- --env production`, and again with `--apply --confirm <database>`. It never changes documents or drops anything.
6. Run `npm run check:env` on the backend host. It lists what is missing without printing values.

Existing customers and their roles are kept. Everyone has to sign in once more, because the old browser tokens are no longer accepted. Staff are asked to set up two-step sign-in the first time.

## Environment

Backend: every variable is explained in `camx-backend/.env.example`. The server refuses to start in production without a strong `SECRET_KEY`, exact `CORS_ALLOWED_ORIGINS` and `MONGO_URI`.

Frontend:

| Variable | Needed for |
| --- | --- |
| `API_BASE_URL` | HTTPS address of the backend. Read when the server runs, never sent to browsers |
| `STOREFRONT_KEY` | Same value as on the backend. Without it all visitors share one rate limit |
| `NEXT_PUBLIC_SITE_URL` | Canonical links, sitemap, feed |
| `NEXT_PUBLIC_CLOUDINARY_*` | Picture and video upload in admin |

`NEXT_PUBLIC_*` values are fixed at build time, so rebuild after changing one. Page data is also read during the build, so the backend must be running then.

Google sign-in needs only `GOOGLE_CLIENT_ID` on the backend, and the shop's address in the client's authorised JavaScript origins. Analytics, Google Ads, Meta Pixel and search console codes are entered in Admin > Settings.

## Staging

A copy of the shop where everything can be tried. It uses the same code with these differences:

| Setting | Staging value |
| --- | --- |
| Backend `APP_ENV` / `NODE_ENV` | `staging` / `production` |
| Backend `STAGING_MONGO_URI` | A separate database whose name contains `staging`. The server refuses the production address |
| Backend `MAIL_REDIRECT_TO` | Your own mailbox. Every message goes there; nothing is sent while it is empty |
| Backend `PAYHERE_SANDBOX` | `true`, with sandbox credentials |
| Backend `STORE_URL`, `CORS_ALLOWED_ORIGINS` | The staging shop's address |
| Frontend `API_BASE_URL`, `NEXT_PUBLIC_SITE_URL` | The staging addresses |

After deploying, check it from any computer. The command only reads public pages:

```bash
npm run smoke -- https://staging.example.lk https://api-staging.example.lk
```

The GitHub workflow "Check a deployed shop" does the same. It can check the live site too.

Protect the staging shop with the host's password or access protection, so it is not indexed.

Use its own secrets, never the production ones. Do not copy customer data into staging.

## Order of deployment

Backend first, then frontend: the new pages use addresses the old backend does not have.

```bash
# backend
npm ci --omit=dev && npm start     # then check /health/ready
# frontend
npm ci && npm run build && npm start
```

Between the two steps the old frontend cannot sign anyone in, because it still expects a browser token. Do both in one short maintenance window.

Then run `npm run smoke -- https://camx.lk`, and check by hand: sign-in, sign-in with Google, a cash on delivery test order (cancel it afterwards), `/admin`, and one email arriving (`npm run check:mail` on the backend).

## Branches

Nothing has to be migrated. All existing stock belongs to the main store until goods are sent elsewhere with a transfer (Admin > Branches, Admin > Transfers).

## Watching it

- `/health/live`: the process answers. `/health/ready`: the database answers too. Point the host's health check at `ready`.
- Logs are one JSON object per line. Search for `"level":"error"` and `"level":"security"`.
- `ERROR_WEBHOOK_URL` sends a short text for each new kind of error, for example to Slack.
- Admin > Emails shows messages that could not be sent. Admin > Payments shows payments that need attention.

## Rollback

1. Redeploy the previous frontend version, then the previous backend version, one directly after the other.
2. The database can stay as it is: new fields and collections are ignored by the old code. The old admin does not know the newer order statuses, pre-orders, or open tills, so finish or note those first. Total stock stays correct, but the old version knows no branches: bring goods back to the main store with transfers first.
3. Restore a backup only if data is damaged. It removes every order placed since.
