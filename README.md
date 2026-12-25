# CAMX frontend

The CAMX.lk shop and admin: Next.js 16, React 19, TypeScript, Tailwind CSS 4. It needs the [backend](https://github.com/Kelumsameera/camx-backend).

## Local development

```bash
npm install
cp .env.example .env    # set NEXT_PUBLIC_API_BASE=http://localhost:5000
npm run dev             # http://localhost:3000
```

## Checks

```bash
npm test
npm run lint
npm run build
```

## Documents

- [Development status](docs/DEVELOPMENT_STATUS.md): what works, how it was checked, what is missing
- [Deployment and rollback](docs/DEPLOYMENT.md)
- [Payments](docs/payment-integration-status.md)
