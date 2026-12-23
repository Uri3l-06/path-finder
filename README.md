# Path Finder

[![CI status](https://github.com/Uri3l-06/path-finder/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Uri3l-06/path-finder/actions/workflows/ci.yml)

Path Finder is a local route-planning application for rectangular grids. Build a map, place obstacles and required waypoints, then inspect a route from a chosen start to a destination. A React interface uses an Express API backed by PostgreSQL.

## Demo

These screenshots come from a real browser session against a temporary local Docker stack, using fictional data.

![Map creation and existing-map form](docs/images/map-setup.jpg)

![A map with an obstacle, waypoint, calculated path, and saved route](docs/images/route-analysis.jpg)

Choose a placement tool and select cells on the grid. The grid also supports arrow keys and Enter. A route can be analyzed without saving it; saved routes can be reopened by UUID. The [validation example](docs/images/validation-error.jpg) shows the response to a missing waypoint name. No hosted demo or verified performance recording is provided.

## Features

- Create, open by UUID, edit, and delete maps; place, edit, and remove square obstacles and named waypoints.
- Choose transient start and destination cells, analyze a route, and inspect its path, distance, strategy, and optimality flag.
- Save, reopen, update, and delete route snapshots by UUID. A reopened snapshot is marked potentially stale until recalculated; its stored path is not redrawn automatically.
- Use the API for user CRUD and request statistics. These functions are not present in the React interface.

There is no map or route listing endpoint. Keep the UUIDs shown by the application if you want to reopen records after leaving the page.

## Architecture

```mermaid
flowchart LR
    UI[React and Vite UI] -->|/api| HTTP[Express routes and controllers]
    HTTP --> Services[Application services]
    Services --> Domain[Grid validation and pathfinding]
    Services --> Repos[Repository adapters]
    Repos --> ORM[Sequelize models]
    ORM --> DB[(PostgreSQL)]
```

Services coordinate validation and persistence; domain modules calculate paths without database access. The Docker frontend serves static files through Nginx and proxies `/api` to the backend. See [architecture](docs/architecture.md) for the request flow and persistence tradeoffs.

## Pathfinding algorithm

The default strategy uses breadth-first search (BFS) over four-direction, unweighted grid cells. Square obstacles block their covered cells. Every saved waypoint must be visited before the destination. Segment searches are memoized within one route calculation.

With **up to eight waypoints**, the service tries every waypoint order and selects the shortest complete path. From **nine waypoints onward**, it uses a nearest-neighbor ordering heuristic; these results are **not guaranteed to be globally optimal**. The default cap is 20 waypoints per map, and separate limits bound map dimensions, visited cells per BFS segment, and final path length. See [pathfinding details](docs/pathfinding.md).

## Tech stack

| Component | Purpose |
| --- | --- |
| React 19, Vite 7 | Interactive grid interface and frontend build. |
| Node.js 24, Express 5 | HTTP API and application entry point. |
| Sequelize 6, PostgreSQL 17 | Persistence for maps, spatial resources, routes, users, and request tracking. |
| Jest 30, Vitest 5, Testing Library | Backend unit/service tests and frontend interaction tests. |
| ESLint 9, Docker Compose, GitHub Actions | Static checks, local stack, and CI definition. |

Exact installed versions are resolved by `pnpm-lock.yaml`. The selected Node release is in `.node-version`; `package.json` pins pnpm 11.29.1.

## Getting started

### Docker Compose

Requirements: Docker with Compose v2. The stack is a **local demo** and uses only fictional data.

```bash
cp .env.example .env
# Edit the ignored .env file: set unique, non-empty DB_USER and DB_PASSWORD.
docker compose --env-file .env up --build -d --wait
# Open http://127.0.0.1:5173
```

All published ports bind to `127.0.0.1`. The application database uses a named volume. Stop the stack with `docker compose --env-file .env down`; this keeps that volume. Do not add `-v` unless you intentionally want to erase disposable local data. An existing volume keeps its original database credentials when `.env` changes.

### Local Node.js and pnpm

Use Node.js 24.24.0 and pnpm 11.29.1. Install once from the repository root, then start PostgreSQL, the API, and Vite in separate terminals:

```bash
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env
# Set unique DB_USER and DB_PASSWORD in .env.
docker compose --env-file .env up -d --wait postgres
pnpm start
```

```bash
pnpm --filter path-finder-frontend dev
# Open http://127.0.0.1:5173
```

The local API listens on `127.0.0.1:3000`; Vite proxies `/api` to it. A compatible PostgreSQL 17 instance can replace the Compose database if the ignored `.env` points to it. Required credentials have no usable defaults. `GET /health` checks HTTP liveness after startup. See [API reference](docs/api.md) for request examples.

## Testing and quality

```bash
pnpm lint
pnpm test
pnpm test:ui
pnpm test:coverage
pnpm --filter path-finder-frontend build
```

`pnpm test` covers backend domain, services, controllers, middleware, and configuration without resetting a database. `pnpm test:ui` covers React interactions with a simulated API; it is not a browser E2E suite. Coverage is calculated for selected backend modules only. The destructive API E2E suite runs separately against a dedicated PostgreSQL `tmpfs` service and an explicit safety guard; follow [the E2E procedure](docs/e2e-tests.md). [Testing details](docs/testing.md) describe the coverage scope and CI gates.

## Continuous integration

[GitHub Actions CI](.github/workflows/ci.yml) is configured for pushes to `main` and pull requests. It installs from the frozen lockfile, runs lint, backend and UI tests, selected backend coverage, guarded API E2E against temporary PostgreSQL, and the frontend build. It uploads coverage as an artifact. The [latest CI runs](https://github.com/Uri3l-06/path-finder/actions/workflows/ci.yml) provide the current validation status; a successful run is available for the published `main` branch.

## Limitations

- The API has no authentication, authorization, or resource ownership checks. Do not expose this stack to the public Internet or use real personal data.
- Movement is four-direction and unweighted on a rectangular grid. There are no diagonal or weighted paths. The nine-plus waypoint heuristic may miss the shortest global route.
- The default limits are a 200 × 200 map, 20 waypoints, 40,000 visited positions per BFS segment, and a 10,000-position final path. These are safeguards, not throughput guarantees.
- Database tables are initialized with `sequelize.sync()`; there are no versioned migrations for preserving data across schema changes.
- Frontend tests use jsdom and mocked API calls. A local browser smoke test has been performed, but no automated browser suite or validated performance results are included.

## License and credits

Copyright (c) 2026 Uriel España Abrajan. Code owned by the copyright holder is available under the [MIT License](LICENSE). This license does not relicense third-party packages, assets, or other material; dependencies retain their own license terms and notices. The original project was developed in a course context under the Git alias `Uri3l-06`. This independent portfolio snapshot does not import the institutional Git history. Security, reproducibility, testing, CI, and documentation improvements for the portfolio release were prepared with Codex assistance. Academic task notes, older terminal captures, and the unverified video were excluded. The screenshots above were captured from this application on 22 December 2026 using fictional local data.
