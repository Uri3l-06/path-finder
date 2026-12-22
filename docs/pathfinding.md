# Pathfinding and its limits

The grid has integer coordinates `(x, y)` with origin `(0, 0)`. A map is rectangular. Obstacles occupy square areas; their cells are excluded from search. Start and destination are transient choices in the UI. Waypoints are persisted and every valid waypoint must be visited by a calculated route.

## Route calculation

1. `src/services/route.service.js` validates IDs, coordinates, map dimensions, obstacle placement, waypoint count, and blocked start/destination cells before searching.
2. `src/domain/pathfinding/bfs.strategy.js` runs breadth-first search on four-direction, unweighted neighbors. BFS returns a shortest segment in steps when it finds one. It stops if the configured visited-position budget is exceeded.
3. `createMemoizedPathFinder()` in `src/domain/pathfinding/route.analysis.js` caches directed segment results within one calculation. The cache is discarded after the request; it is not cross-request storage.
4. The service checks whether each waypoint is reachable from the start. `POST /api/routes/analyze` returns a structured `reachable: false` result for unreachable waypoints. Create/update returns a validation error instead of saving an incomplete route.
5. For one to eight waypoints, `findExactRoute()` enumerates every waypoint order, joins BFS segments without repeating a join cell, and selects the shortest complete path. For nine or more, `findNearestNeighborRoute()` chooses the nearest reachable next waypoint greedily. It does not backtrack or guarantee a globally shortest route. The response exposes `optimizationStrategy`, `consideredAllRoutes`, and `optimal`.
6. `isValidPath()` checks the final path before the service returns or stores it. `distance` counts steps (`path.length - 1`). `duration` is currently one arbitrary unit per step, not a real travel-time estimate. `calculationTimeMs` is per-request timing, not a performance benchmark.

## Safeguards

| Setting | Default | Meaning |
| --- | ---: | --- |
| `MAX_MAP_WIDTH`, `MAX_MAP_HEIGHT` | 200 each | Maximum grid dimensions. |
| `MAX_WAYPOINTS` | 20 | Maximum persisted waypoints per map and accepted for analysis; configuration accepts 1–32. |
| `MAX_VISITED_POSITIONS` | 40,000 | Maximum positions examined in one BFS segment. |
| `MAX_PATH_LENGTH` | 10,000 | Maximum accepted final path positions. |

Exact ordering grows factorially with waypoint count, which is why the implementation switches after eight. Segment memoization avoids repeated BFS for the same directed endpoints during one request, but it does not remove the cost of enumerating orders. The greedy method bounds ordering work more gently at the cost of optimality. These limits do not prove throughput, latency under load, or memory safety in production.

For examples of the analysis response, see [API](api.md).
