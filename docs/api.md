# HTTP API

Base URL for the local Docker stack: `http://127.0.0.1:3000/api`. The frontend uses same-origin `/api` through Nginx or the Vite proxy. Requests and successful resource responses use JSON. Validation failures return an `error` object with a code and message; missing resources return 404. There is no authentication or authorization, so keep the API on loopback with fictional records.

## Main workflow

Create a map:

```bash
curl -sS -X POST http://127.0.0.1:3000/api/maps \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo field","dimensions":{"width":12,"height":8}}'
```

Copy the returned map `id` into the next requests. These examples use a placeholder that you must replace with that UUID:

```bash
curl -sS -X POST http://127.0.0.1:3000/api/obstacles \
  -H 'Content-Type: application/json' \
  -d '{"mapId":"<MAP_UUID>","position":{"x":3,"y":3},"size":1}'

curl -sS -X POST http://127.0.0.1:3000/api/waypoints \
  -H 'Content-Type: application/json' \
  -d '{"mapId":"<MAP_UUID>","position":{"x":6,"y":3},"name":"Delivery point"}'

curl -sS -X POST http://127.0.0.1:3000/api/routes/analyze \
  -H 'Content-Type: application/json' \
  -d '{"mapId":"<MAP_UUID>","startPoint":{"x":0,"y":0},"destinationPoint":{"x":9,"y":5}}'
```

A reachable analysis includes `optimalPath`, `distance`, `optimizationStrategy`, `consideredAllRoutes`, and `optimal`. `optimal: true` applies to the exhaustive waypoint-order branch (up to eight waypoints); nine or more use `nearest-neighbor` and return `optimal: false`. To persist a route, send the same route body to `POST /api/routes`. A saved route can be reopened with `GET /api/routes/<ROUTE_UUID>`; it is a snapshot and does not automatically follow later map edits.

## Endpoints

| Resource | Operations |
| --- | --- |
| Maps | `POST /maps`, `GET /maps/:id`, `PUT /maps/:id`, `DELETE /maps/:id`; `GET /maps/:mapId/obstacles`, `GET /maps/:mapId/waypoints`. |
| Obstacles | `POST /obstacles`, `GET /obstacles/:obstacleId`, `PUT /obstacles/:obstacleId`, `DELETE /obstacles/:obstacleId`. |
| Waypoints | `POST /waypoints`, `GET /waypoints/:waypointId`, `PUT /waypoints/:waypointId`, `DELETE /waypoints/:waypointId`. |
| Routes | `POST /routes/analyze`, `POST /routes`, `GET /routes/:id`, `PUT /routes/:id`, `DELETE /routes/:id`. |
| Users | `POST /users`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id`. These are API-only and must use fictional data. |
| Statistics | `GET /stats/requests`, `/stats/response-times`, `/stats/status-codes`, `/stats/popular-endpoints`. These are API-only and request counts may be approximate under concurrency. |

There is no global list endpoint for maps, routes, or users, and no pagination. `connections` is accepted and checked only on map creation for backward compatibility; it is not stored or used by the route algorithm. The [Postman collection](../postman/PathFinder.postman_collection.json) demonstrates the larger API sequence using example data.
