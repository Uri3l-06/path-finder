export function createPositionKey(position) {
  return `${position.x}:${position.y}`;
}

export function isInsideMap(position, map) {
  return (
    Number.isInteger(position.x) &&
    Number.isInteger(position.y) &&
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < map.width &&
    position.y < map.height
  );
}

export function createBlockedCells(obstacles) {
  const blockedCells = new Set();

  for (const obstacle of obstacles) {
    const size = obstacle.size ?? 1;

    for (let xOffset = 0; xOffset < size; xOffset += 1) {
      for (let yOffset = 0; yOffset < size; yOffset += 1) {
        blockedCells.add(
          createPositionKey({
            x: obstacle.x + xOffset,
            y: obstacle.y + yOffset
          })
        );
      }
    }
  }

  return blockedCells;
}

export function areasOverlap(first, second) {
  return (
    first.x < second.x + second.size &&
    first.x + first.size > second.x &&
    first.y < second.y + second.size &&
    first.y + first.size > second.y
  );
}
