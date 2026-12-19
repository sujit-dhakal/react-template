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

| Command             | Description                        |
| ------------------- | ---------------------------------- |
| `pnpm dev`          | Start the development server       |
| `pnpm build`        | Create a production build          |
| `pnpm start`        | Run the production build           |
| `pnpm lint`         | Lint with ESLint                   |
| `pnpm typecheck`    | Generate route types and run `tsc` |
| `pnpm format`       | Format with Prettier               |
| `pnpm format:check` | Check formatting                   |

## Backend communication

The browser calls the same-origin path `/api/v1/*`, which a Route Handler forwards to `API_URL` at request time. Server Components call `API_URL` directly. This keeps cookies first-party, avoids CORS, and lets one build run in any environment.
