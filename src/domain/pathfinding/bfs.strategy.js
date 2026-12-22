import { createPositionKey, isInsideMap } from "../spatial.js";

function getNeighborPositions(position) {
  return [
    { x: position.x + 1, y: position.y },
    { x: position.x - 1, y: position.y },
    { x: position.x, y: position.y + 1 },
    { x: position.x, y: position.y - 1 }
  ];
}

function reconstructPath(destination, previousPositions) {
  const path = [];
  let currentPosition = destination;

  while (currentPosition !== undefined) {
    path.push(currentPosition);
    currentPosition = previousPositions.get(createPositionKey(currentPosition));
  }

  return path.reverse();
}

export const bfsStrategy = Object.freeze({
  name: "bfs",
  findPath(map, start, destination, blockedCells, options = {}) {
    const queue = [start];
    const visitedPositions = new Set([createPositionKey(start)]);
    const previousPositions = new Map();
    let queueIndex = 0;

    while (queueIndex < queue.length) {
      const currentPosition = queue[queueIndex];
      queueIndex += 1;

      if (queueIndex > (options.maxVisitedPositions ?? Infinity)) {
        return null;
      }

      if (createPositionKey(currentPosition) === createPositionKey(destination)) {
        return reconstructPath(currentPosition, previousPositions);
      }

      for (const neighborPosition of getNeighborPositions(currentPosition)) {
        const neighborKey = createPositionKey(neighborPosition);
        const canVisit =
          isInsideMap(neighborPosition, map) &&
          blockedCells.has(neighborKey) === false &&
          visitedPositions.has(neighborKey) === false;

        if (canVisit) {
          visitedPositions.add(neighborKey);
          previousPositions.set(neighborKey, currentPosition);
          queue.push(neighborPosition);
        }
      }
    }

    return null;
  }
});
