import { createPositionKey, isInsideMap } from "../spatial.js";

export function filterValidWaypoints(map, waypoints, blockedCells) {
  return waypoints.filter((waypoint) => (
    waypoint.mapId === map.id &&
    isInsideMap(waypoint, map) &&
    blockedCells.has(createPositionKey(waypoint)) === false
  ));
}

export function createMemoizedPathFinder(strategy, map, blockedCells, options = {}) {
  const cache = new Map();

  return function findPath(start, destination) {
    const key = `${createPositionKey(start)}|${createPositionKey(destination)}`;

    if (cache.has(key)) return cache.get(key);

    const path = strategy.findPath(map, start, destination, blockedCells, options);
    cache.set(key, path);
    return path;
  };
}

export function checkWaypointReachability(start, waypoints, findPath) {
  const unreachablePoints = waypoints.reduce((unreachable, waypoint) => {
    if (findPath(start, waypoint) === null) {
      unreachable.push(waypoint);
    }
    return unreachable;
  }, []);

  return {
    reachable: unreachablePoints.length === 0,
    unreachablePoints
  };
}

export function* createWaypointOrders(waypoints, prefix = []) {
  if (waypoints.length === 0) {
    yield prefix;
    return;
  }

  for (let index = 0; index < waypoints.length; index += 1) {
    yield* createWaypointOrders(
      [...waypoints.slice(0, index), ...waypoints.slice(index + 1)],
      [...prefix, waypoints[index]]
    );
  }
}

function buildPath(stops, findPath) {
  return stops.slice(0, -1).reduce((completePath, start, index) => {
    if (completePath === null) return null;

    const segment = findPath(start, stops[index + 1]);
    if (segment === null) return null;

    return [...completePath, ...(index === 0 ? segment : segment.slice(1))];
  }, []);
}

function findExactRoute(start, destination, waypoints, findPath) {
  let bestPath = null;
  let routesCount = 0;

  for (const order of createWaypointOrders(waypoints)) {
    routesCount += 1;
    const path = buildPath([start, ...order, destination], findPath);

    if (path !== null && (bestPath === null || path.length < bestPath.length)) {
      bestPath = path;
    }
  }

  return {
    path: bestPath,
    consideredAllRoutes: true,
    routesCount,
    optimizationStrategy: "permutations",
    optimal: bestPath !== null
  };
}

function findNearestNeighborRoute(start, destination, waypoints, findPath) {
  const pending = [...waypoints];
  const ordered = [];
  let current = start;

  while (pending.length > 0) {
    const candidates = pending
      .map((waypoint) => ({ waypoint, path: findPath(current, waypoint) }))
      .filter(({ path }) => path !== null)
      .sort((first, second) => first.path.length - second.path.length);

    if (candidates.length === 0) break;

    current = candidates[0].waypoint;
    ordered.push(current);
    pending.splice(pending.indexOf(current), 1);
  }

  const path = pending.length === 0
    ? buildPath([start, ...ordered, destination], findPath)
    : null;

  return {
    path,
    consideredAllRoutes: false,
    routesCount: path === null ? 0 : 1,
    optimizationStrategy: "nearest-neighbor",
    optimal: false
  };
}

export function findBestRoute(start, destination, waypoints, findPath, exactLimit = 8) {
  return waypoints.length <= exactLimit
    ? findExactRoute(start, destination, waypoints, findPath)
    : findNearestNeighborRoute(start, destination, waypoints, findPath);
}
