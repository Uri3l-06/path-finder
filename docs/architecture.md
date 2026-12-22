# Architecture

Path Finder separates presentation, request handling, route calculation, and persistence. The frontend and API share no database connection: all UI operations use `/api` through the Vite development proxy or the Docker Nginx proxy.

## Request flow

1. `frontend/src/components/MapSetup.jsx` creates or opens a map; `MapWorkspace.jsx` manages spatial editing and route analysis. `frontend/src/api/client.js` centralizes JSON requests and user-facing errors.
2. `src/app.js` mounts Express routes and centralized error handling. Route modules call controllers, which delegate to services. The tracking middleware records request statistics; these counts should not be treated as exact under concurrent traffic.
3. Services in `src/services/` validate request data and coordinate repositories. `map.service.js` uses a transaction for map creation/update with obstacles. `route.service.js` loads map data, invokes the registered BFS strategy, and saves a route only for create/update operations.
4. Pure domain modules in `src/domain/` handle grid checks, BFS, waypoint ordering, path validation, and statistics aggregation. They can be tested without PostgreSQL.
5. `src/repositories/sequelize.repositories.js` adapts Sequelize models under `src/models/` to the service contracts. PostgreSQL stores maps, obstacles, waypoints, route snapshots, users, and tracking records.

```mermaid
flowchart TD
    React[MapSetup / MapWorkspace] --> Client[API client]
    Client --> Express[Express routes / controllers]
    Express --> Service[Map, obstacle, waypoint, route services]
    Service --> Domain[Spatial checks / BFS / waypoint analysis]
    Service --> Repo[Sequelize repository adapters]
    Repo --> Models[Sequelize models]
    Models --> PG[(PostgreSQL)]
    Express --> Tracking[Tracking middleware / statistics]
    Tracking --> Repo
```

## Important boundaries

- `POST /api/routes/analyze` calculates a route without writing one. `POST /api/routes` and `PUT /api/routes/:id` calculate before persisting a snapshot. A later map edit does not recalculate previously saved routes.
- The React UI exposes maps, obstacles, waypoints, and routes. User CRUD and statistics are API-only. There is no global map or route listing, so reopening requires a UUID.
- Map creation still validates a legacy `connections` field for compatibility, but does not persist, return, or use it in pathfinding. The UI no longer offers that field.
- `src/server.js` checks database credentials, authenticates, and calls `sequelize.sync()` on startup. This is suitable for a disposable local demo, not a versioned migration workflow.
- The default server bind host is loopback. Compose changes the bind host inside its backend container only, while all host-published ports remain on loopback. `GET /health` reports HTTP liveness, not continuous database readiness.
- No authentication or ownership layer exists. The API and database must remain local and contain fictional data.

See [pathfinding](pathfinding.md) for the algorithm and [API](api.md) for the exposed endpoints.
