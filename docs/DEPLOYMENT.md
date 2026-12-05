> Status: Current | Last updated: 2026-12-05

# Admin deployment

Configure [.env.example](../.env.example) as `.env.local`. Use the local backend and a separate Next.js port for local development.

| Variable                   | Use                                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `INTERNAL_API_BASE_URL`    | Server-to-backend URL, including `/v1`. Use `http://localhost:3000/v1` locally or `http://backend:3000/v1` inside Compose. |
| `NEXT_PUBLIC_API_BASE_URL` | Fallback server base URL. Browser application requests use same-origin `/api/proxy/*`.                                     |
| `NEXT_PUBLIC_API_URL`      | Legacy fallback in shared API config.                                                                                      |
| `PORT`, `NODE_ENV`         | Next.js runtime port and mode. Container defaults are 3000 and production.                                                 |
| `HOST_PORT`                | Compose host port, default 3001.                                                                                           |

`npm run build` builds standalone Next.js output and copies static assets. `npm start` runs the standalone server. [Dockerfile](../Dockerfile) and [Compose](../docker-compose.yml) serve on port 3000 inside the container. Use HTTPS for the deployed portal and secure cookies. Probe `/api/health` for the admin app and `/v1/health` on the backend. [Vercel](../vercel.json) uses the npm build script, legacy peer dependency installation and response headers including X-Frame-Options DENY. [CI](../.github/workflows/ci.yml) defines repository checks.

## Markdown link verification

The `Documentation` workflow runs `Markdown internal links` (`markdown-links`) on pushes, pull requests, and manual runs. Lychee checks repository-local Markdown links and heading anchors offline. A broken link fails the job.

## Browser CI

The Admin CI build used by Playwright and the Playwright process use a loopback backend URL. Production image build arguments remain part of the Docker build step. Prettier accepts the checkout line ending on Windows and GitHub-hosted Linux runners.
