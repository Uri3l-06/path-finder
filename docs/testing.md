# Testing and quality gates

## Local commands

From the repository root after `pnpm install --frozen-lockfile`:

```bash
pnpm lint
pnpm test
pnpm test:ui
pnpm test:coverage
pnpm --filter path-finder-frontend build
```

- Jest runs backend domain, service, controller, middleware, configuration, and E2E-guard tests without a database reset. `package.json` limits discovery to `tests/**/*.test.js` and excludes the destructive API suite from the default command.
- Vitest and Testing Library run `frontend/tests/**/*.test.jsx` in jsdom. They test map creation, grid interactions, route analysis display, and API error handling with mocked requests. They do not launch a browser or verify a live API.
- ESLint checks JavaScript, JSX, and React Hooks. The build transforms the React app with Vite.
- Jest coverage thresholds are 70% for statements, branches, functions, and lines. The measured scope is selected backend services, controllers, domain, errors, repository contracts, and middleware. It excludes models, routes, configuration, server bootstrap, and frontend code. A percentage from this command must not be presented as whole-application coverage.

## Destructive API E2E

Follow [the isolated E2E procedure](e2e-tests.md). It starts PostgreSQL on a separate loopback port with a `tmpfs` data directory, a dedicated database and user, explicit destructive consent, and a guard that checks both configured and connected database identities before `sync({ force: true })` or truncation. The tests exercise real HTTP requests through Express and Sequelize; `pnpm test:e2e` is intentionally separate from `pnpm test`.

## CI

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) defines push/PR gates on Ubuntu: exact pnpm/Node setup, frozen installation, lint, backend tests, UI tests, selected backend coverage, isolated PostgreSQL E2E, frontend build, and a coverage artifact. The workflow has read-only repository permissions and no deployment step. It has not yet produced a verified remote run; the local phase-2 and phase-3 reports are separate evidence.

## Other evidence and limits

The original project has a JMeter API workflow, but it is excluded from this copy pending review of its pre-existing local changes. No validated load or latency result is included. The real screenshots linked from the README document a manual browser smoke test; they do not replace automated browser regression tests. Current pass counts belong in dated validation reports rather than in a permanent README badge.
