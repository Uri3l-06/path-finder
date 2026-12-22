import { createPositionKey, isInsideMap } from "./spatial.js";

export function hasCyclicConnections(connections = []) {
  const graph = new Map();

  for (const { source, target } of connections) {
    if (graph.has(source) === false) graph.set(source, []);
    graph.get(source).push(target);
  }

  const visited = new Set();
  const active = new Set();

  function visit(node) {
    if (active.has(node)) return true;
    if (visited.has(node)) return false;

    visited.add(node);
    active.add(node);

    for (const target of graph.get(node) ?? []) {
      if (visit(target)) return true;
    }

    active.delete(node);
    return false;
  }

  return [...graph.keys()].some(visit);
}

export function isValidPath(path, map, blockedCells, startPoint, destinationPoint, waypointPositions) {
  if (Array.isArray(path) === false || path.length === 0) return false;
  if (path[0].x !== startPoint.x || path[0].y !== startPoint.y) return false;
  if (path.at(-1).x !== destinationPoint.x || path.at(-1).y !== destinationPoint.y) return false;
  if (waypointPositions.some((waypoint) => path.some((position) => position.x === waypoint.x && position.y === waypoint.y) === false)) return false;

  return path.every((position, index) => {
    if (isInsideMap(position, map) === false) return false;
    if (blockedCells.has(createPositionKey(position))) return false;
    if (index === 0) return true;

    const previous = path[index - 1];
    return Math.abs(position.x - previous.x) + Math.abs(position.y - previous.y) === 1;
  });
}
