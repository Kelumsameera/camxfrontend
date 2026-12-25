# CAMX frontend

The CAMX.lk shop and admin: Next.js 16, React 19, TypeScript, Tailwind CSS 4. It needs the [backend](https://github.com/Kelumsameera/camx-backend).

## Local development

```bash
npm install
cp .env.example .env    # the defaults fit a local backend
npm run dev             # http://localhost:3000
```

## Checks

```bash
npm test
npm run lint
npm run build
npm run test:e2e        # after a build; needs ../camx-backend and its local database (npm run db:local)
```

The browser tests start their own API and shop on ports 5100 and 3100 with a database that is emptied on every run (`camx_e2e_dev`). Set `E2E_CHANNEL=chrome` to use the installed Chrome.

## Documents

- [Development status](docs/DEVELOPMENT_STATUS.md): what works, how it was checked, what is missing
- [Deployment and rollback](docs/DEPLOYMENT.md)
- [Payments](docs/payment-integration-status.md)

## Related code

- [CAMX backend](https://github.com/Kelumsameera/camx-backend)
- [CAMX web experience](https://github.com/Kelumsameera/camx-lk)
- [Other CAMX frontend](https://github.com/Kelumsameera/camx_frontend)

The two frontend repositories overlap. Confirm which one the live site is deployed from before archiving either.
