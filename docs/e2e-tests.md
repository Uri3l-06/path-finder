# Path Finder E2E tests

These tests **drop and recreate tables** and then truncate them after each case. Run them only against the temporary PostgreSQL service in `compose.e2e.yaml`. They are separate from `pnpm test` and `pnpm test:coverage`.

## Isolated setup

1. Copy `.env.e2e.example` to ignored `.env.e2e`.
2. Choose a unique test password and set both `DB_PASSWORD` and `E2E_DB_PASSWORD` to that value. Set `PATH_FINDER_E2E_ALLOW_DESTRUCTIVE=1` only for this temporary service.
3. Start the dedicated container: `docker compose --env-file .env.e2e -f compose.e2e.yaml up -d postgres-e2e`.
4. Run `DOTENV_CONFIG_PATH=.env.e2e pnpm test:e2e`.
5. Stop and remove the temporary service: `docker compose --env-file .env.e2e -f compose.e2e.yaml down`.

The Compose service uses a `tmpfs` data directory, database and user `path_finder_e2e`, and binds host port `55432` to `127.0.0.1`. Data disappears when the container stops. Do not use a shared PostgreSQL instance. Never reuse application credentials.

Before connecting, the test guard requires `NODE_ENV=test`, the explicit consent variable, the exact loopback host, port, database, user, and a non-placeholder password. After connecting, it queries `current_database()` and `current_user` and checks the actual identity before `sync({ force: true })` and every truncate. The suite never silently overrides `DB_NAME`.

## Covered flows

The suite exercises user CRUD, map creation and resize, obstacle and waypoint validation, route analysis and persistence, and cascade deletion through the real HTTP API. It uses fictional records only.
