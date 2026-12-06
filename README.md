> Status: Current | Last updated: 2026-12-05

# HealthDastaan Admin

Administrative workspace for user and administrator management, practitioner and organization review, patient identity reconciliation, feature flags, and compliance.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev -- --port 3002
```

For a local backend, set `INTERNAL_API_BASE_URL=http://localhost:3000/v1`. The example also declares `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_URL`, `PORT`, and `NODE_ENV`. See [deployment](docs/DEPLOYMENT.md).

Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, and `npm start`. Other scripts are `test:watch`, `format`, `format:check`, `docker:up`, and `docker:down`.

[Admin docs](docs/README.md) · [Changelog](CHANGELOG.md) · [Backend hub on GitHub](https://github.com/aabdulrafay/healthdastaanbackend/blob/development/docs/README.md)

For a sibling backend checkout, open `../healthdastaanbackend/docs/README.md` locally.
