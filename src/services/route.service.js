import { bfsStrategy } from "../domain/pathfinding/bfs.strategy.js";
import { validateUuid } from "../domain/identifiers.js";
import { isValidPath } from "../domain/map.validation.js";
import { createStrategyRegistry } from "../domain/pathfinding/strategy.registry.js";
import {
  checkWaypointReachability,
  createMemoizedPathFinder,
  filterValidWaypoints,
  findBestRoute
} from "../domain/pathfinding/route.analysis.js";
import {
  createBlockedCells,
  createPositionKey,
  isInsideMap
} from "../domain/spatial.js";
import { configuration } from "../config/config.js";
import { badRequest, notFound } from "../errors/app.error.js";
import {
  mapRepository,
  obstacleRepository,
  routeRepository,
  waypointRepository
} from "../repositories/sequelize.repositories.js";
import {
  requireCreatable,
  requireDeletable,
  requireReadable,
  requireUpdatable
} from "../repositories/contracts.js";

const TIME_PER_STEP = 1;
const defaultStrategyRegistry = createStrategyRegistry([bfsStrategy]);

function validateRouteInput(data) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw badRequest("Route data is required");
  }

  if (data.mapId === undefined || data.mapId === null) {
    throw badRequest("Map id is required");
  }

  validateUuid(data.mapId, "Map id");

  if (typeof data.startPoint !== "object" || data.startPoint === null) {
    throw badRequest("Start point is required");
  }

  if (typeof data.destinationPoint !== "object" || data.destinationPoint === null) {
    throw badRequest("Destination point is required");
  }

  if (
    Number.isInteger(data.startPoint.x) === false ||
    Number.isInteger(data.startPoint.y) === false
  ) {
    throw badRequest("Start point coordinates must be integers");
  }

  if (
    Number.isInteger(data.destinationPoint.x) === false ||
    Number.isInteger(data.destinationPoint.y) === false
  ) {
    throw badRequest("Destination point coordinates must be integers");
  }
}

function validateMapConfiguration(map, obstacles, waypoints) {
  if (
    Number.isInteger(map.width) === false ||
    map.width <= 0 ||
    Number.isInteger(map.height) === false ||
    map.height <= 0
  ) {
    throw badRequest("Map dimensions are invalid");
  }

  for (const obstacle of obstacles) {
    const sizeIsValid = Number.isInteger(obstacle.size ?? 1) && (obstacle.size ?? 1) > 0;
    const endPosition = {
      x: obstacle.x + (obstacle.size ?? 1) - 1,
      y: obstacle.y + (obstacle.size ?? 1) - 1
    };

    if (
      obstacle.mapId !== map.id ||
      sizeIsValid === false ||
      isInsideMap(obstacle, map) === false ||
      isInsideMap(endPosition, map) === false
    ) {
      throw badRequest("Map obstacle configuration is invalid");
    }
  }

  if (waypoints.length > configuration.map.maxWaypoints) {
    throw badRequest("Map exceeds the maximum number of waypoints");
  }

  const blockedCells = createBlockedCells(obstacles);

  const validWaypoints = filterValidWaypoints(map, waypoints, blockedCells);

  if (validWaypoints.length === 0) {
    throw badRequest("Map must contain at least one valid waypoint");
  }

  if (validWaypoints.length !== waypoints.length) {
    throw badRequest("Map waypoint configuration is invalid");
  }

  return { blockedCells, validWaypoints };
}

function validateRoutePoints(start, destination, map, blockedCells) {
  if (isInsideMap(start, map) === false) {
    throw badRequest("Start point is outside the map");
  }

  if (isInsideMap(destination, map) === false) {
    throw badRequest("Destination point is outside the map");
  }

  if (blockedCells.has(createPositionKey(start))) {
    throw badRequest("Start point is on an obstacle");
  }

  if (blockedCells.has(createPositionKey(destination))) {
    throw badRequest("Destination point is on an obstacle");
  }
}

function formatRoute(route) {
  return {
    id: route.id,
    mapId: route.mapId,
    startPoint: { x: route.startX, y: route.startY },
    destinationPoint: { x: route.destinationX, y: route.destinationY },
    optimizedPath: route.optimizedPath,
    distance: route.distance,
    duration: route.duration,
    ...(route.calculationTimeMs === undefined ? {} : { calculationTimeMs: route.calculationTimeMs }),
    createdAt: route.createdAt,
    updatedAt: route.updatedAt
  };
}

export function makeRouteService({
  maps,
  obstacles,
  waypoints,
  routes,
  strategyRegistry = defaultStrategyRegistry
}) {
  requireReadable(maps);
  requireReadable(routes);
  requireCreatable(routes);
  requireUpdatable(routes);
  requireDeletable(routes);

  async function calculateRoute(data, reportUnreachable = false) {
    validateRouteInput(data);
    const map = await maps.findById(data.mapId);

    if (map === null) {
      throw notFound("Map");
    }

    const [mapObstacles, mapWaypoints] = await Promise.all([
      obstacles.findByMapId(map.id),
      waypoints.findByMapId(map.id)
    ]);
    const { blockedCells, validWaypoints } = validateMapConfiguration(map, mapObstacles, mapWaypoints);
    validateRoutePoints(data.startPoint, data.destinationPoint, map, blockedCells);

    const strategy = strategyRegistry.get(data.strategy ?? "bfs");
    const startedAt = performance.now();
    const findPath = createMemoizedPathFinder(strategy, map, blockedCells, {
      maxVisitedPositions: configuration.map.maxVisitedPositions
    });
    const waypointPositions = validWaypoints.map(({ x, y }) => ({ x, y }));
    const reachability = checkWaypointReachability(data.startPoint, waypointPositions, findPath);

    if (reachability.reachable === false) {
      if (reportUnreachable) {
        return {
          analysis: {
            valid: true,
            hasValidWaypoint: true,
            reachable: false,
            unreachablePoints: reachability.unreachablePoints,
            consideredAllRoutes: false,
            routesCount: 0,
            optimizationStrategy: "none",
            optimal: false,
            optimalPath: [],
            distance: null,
            calculationTimeMs: Number((performance.now() - startedAt).toFixed(3)),
            canHandleLargeMap: false
          }
        };
      }

      throw badRequest("Some waypoints are unreachable", {
        unreachablePoints: reachability.unreachablePoints
      });
    }

    const routeAnalysis = findBestRoute(
      data.startPoint,
      data.destinationPoint,
      waypointPositions,
      findPath
    );
    const optimizedPath = routeAnalysis.path;

    if (optimizedPath === null) throw badRequest("Route not found");
    if (optimizedPath.length > configuration.map.maxPathLength) {
      throw badRequest("Route exceeds the maximum length");
    }
    if (isValidPath(optimizedPath, map, blockedCells, data.startPoint, data.destinationPoint, waypointPositions) === false) {
      throw badRequest("Calculated route is invalid");
    }

    const distance = optimizedPath.length - 1;
    const calculationTimeMs = Number((performance.now() - startedAt).toFixed(3));

    return {
      values: {
        mapId: map.id,
        startX: data.startPoint.x,
        startY: data.startPoint.y,
        destinationX: data.destinationPoint.x,
        destinationY: data.destinationPoint.y,
        optimizedPath,
        distance,
        duration: distance * TIME_PER_STEP,
        calculationTimeMs
      },
      analysis: {
        valid: true,
        hasValidWaypoint: true,
        reachable: true,
        unreachablePoints: [],
        consideredAllRoutes: routeAnalysis.consideredAllRoutes,
        routesCount: routeAnalysis.routesCount,
        optimizationStrategy: routeAnalysis.optimizationStrategy,
        optimal: routeAnalysis.optimal,
        optimalPath: optimizedPath,
        distance,
        calculationTimeMs,
        canHandleLargeMap: true
      }
    };
  }

  async function createRoute(data) {
    const calculation = await calculateRoute(data);
    return {
      ...formatRoute(await routes.create(calculation.values)),
      consideredAllRoutes: calculation.analysis.consideredAllRoutes,
      routesCount: calculation.analysis.routesCount,
      optimizationStrategy: calculation.analysis.optimizationStrategy,
      optimal: calculation.analysis.optimal
    };
  }

  async function analyzeRoute(data) {
    return (await calculateRoute(data, true)).analysis;
  }

  async function getRoute(id) {
    validateUuid(id, "Route id");
    const route = await routes.findById(id);

    if (route === null) {
      throw notFound("Route");
    }

    return formatRoute(route);
  }

  async function updateRoute(id, data) {
    validateUuid(id, "Route id");
    const route = await routes.findById(id);

    if (route === null) {
      throw notFound("Route");
    }

    const calculation = await calculateRoute(data);
    await routes.update(route, calculation.values);
    return {
      ...formatRoute(route),
      consideredAllRoutes: calculation.analysis.consideredAllRoutes,
      routesCount: calculation.analysis.routesCount,
      optimizationStrategy: calculation.analysis.optimizationStrategy,
      optimal: calculation.analysis.optimal
    };
  }

  async function deleteRoute(id) {
    validateUuid(id, "Route id");
    const route = await routes.findById(id);

    if (route === null) {
      throw notFound("Route");
    }

    await routes.remove(route);
  }

  return { createRoute, analyzeRoute, getRoute, updateRoute, deleteRoute };
}

const routeService = makeRouteService({
  maps: mapRepository,
  obstacles: obstacleRepository,
  waypoints: waypointRepository,
  routes: routeRepository
});

export const createRoute = routeService.createRoute;
export const analyzeRoute = routeService.analyzeRoute;
export const getRoute = routeService.getRoute;
export const updateRoute = routeService.updateRoute;
export const deleteRoute = routeService.deleteRoute;
