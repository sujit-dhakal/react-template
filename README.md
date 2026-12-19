# react-template

Next.js (App Router) frontend for a separate FastAPI backend. See `CLAUDE.md` for architecture and engineering guidelines.

## Getting started

Requirements: Node.js 24 (see `.nvmrc`) and pnpm (version pinned in `package.json`).

```bash
pnpm install
cp .env.example .env.local   # then set API_URL to your backend
pnpm dev
```

## Scripts

| Command             | Description                                     |
| ------------------- | ----------------------------------------------- |
| `pnpm dev`          | Start the development server                    |
| `pnpm build`        | Create a production build                       |
| `pnpm start`        | Run the production build (`PORT`, default 3000) |
| `pnpm lint`         | Lint with ESLint                                |
| `pnpm typecheck`    | Generate route types and run `tsc`              |
| `pnpm format`       | Format with Prettier                            |
| `pnpm format:check` | Check formatting                                |
| `pnpm test`         | Run unit and component tests                    |
| `pnpm test:e2e`     | Run Playwright tests (build first)              |

## Backend communication

The browser calls the same-origin path `/api/v1/*`, which a Route Handler forwards to `API_URL` at request time. Server Components call `API_URL` directly. This keeps cookies first-party, avoids CORS, and lets one build run in any environment.

## Docker

The image is built once and configured at runtime, so the same image runs in every environment.

```bash
docker build -t react-template .
docker run -p 3000:3000 -e API_URL=https://api.example.com/api/v1 react-template
```

- The container runs as a non-root user and exposes port 3000.
- `GET /api/health` is the liveness probe used by the image's `HEALTHCHECK`.
- The container exits at startup if `API_URL` is missing or invalid.

With Docker Compose (the backend is expected on the host at port 8000 unless `API_URL` is set):

```bash
docker compose up --build                     # production-like
docker compose --profile dev up --build dev   # dev server with hot reload
docker compose --profile dev down -v          # stop dev and remove its volumes
```

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

- **quality** — lint, typecheck, format check, unit and component tests
- **build-e2e** — production build, then Playwright against the standalone server
- **docker** — builds the production image and checks that the container becomes healthy (nothing is pushed)

The workflow uses no secrets and does not deploy.
