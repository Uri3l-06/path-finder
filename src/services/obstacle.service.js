import { areasOverlap, createPositionKey } from "../domain/spatial.js";
import { validateUuid } from "../domain/identifiers.js";
import { badRequest, notFound } from "../errors/app.error.js";
import { mapRepository, obstacleRepository, waypointRepository } from "../repositories/sequelize.repositories.js";

function validateObstacle(values, map) {
  if (typeof values.position !== "object" || values.position === null || Array.isArray(values.position)) {
    throw badRequest("Obstacle data is invalid");
  }
  const { x, y } = values.position;
  if (
    Number.isInteger(x) === false || x < 0 ||
    Number.isInteger(y) === false || y < 0 ||
    Number.isInteger(values.size) === false || values.size <= 0
  ) {
    throw badRequest("Obstacle data is invalid");
  }

  if (x + values.size > map.width || y + values.size > map.height) {
    throw badRequest("Obstacle is outside the map");
  }
}

function formatObstacle(obstacle) {
  return {
    id: obstacle.id,
    mapId: obstacle.mapId,
    position: { x: obstacle.x, y: obstacle.y },
    size: obstacle.size
  };
}

export function makeObstacleService({ maps, obstacles, waypoints }) {
  async function validateSpace(mapId, values, ignoredId) {
    const [existingObstacles, existingWaypoints] = await Promise.all([
      obstacles.findByMapId(mapId),
      waypoints.findByMapId(mapId)
    ]);
    const candidate = { ...values.position, size: values.size };

    if (existingObstacles.some((item) => item.id !== ignoredId && areasOverlap(candidate, item))) {
      throw badRequest("Obstacle overlaps another obstacle");
    }

    const cells = new Set();
    for (let x = 0; x < candidate.size; x += 1) {
      for (let y = 0; y < candidate.size; y += 1) {
        cells.add(createPositionKey({ x: candidate.x + x, y: candidate.y + y }));
      }
    }

    if (existingWaypoints.some((item) => cells.has(createPositionKey(item)))) {
      throw badRequest("Obstacle overlaps a waypoint");
    }
  }

  async function createObstacle(data) {
    if (data?.mapId === undefined) throw badRequest("Map id is required");
    validateUuid(data.mapId, "Map id");
    if (data.position === undefined) throw badRequest("Obstacle position is required");
    const map = await maps.findById(data.mapId);
    if (map === null) throw notFound("Map");

    const values = { position: data.position, size: data.size };
    validateObstacle(values, map);
    await validateSpace(map.id, values);
    return formatObstacle(await obstacles.create({
      mapId: map.id,
      x: values.position.x,
      y: values.position.y,
      size: values.size
    }));
  }

  async function getObstaclesByMap(mapId) {
    validateUuid(mapId, "Map id");
    if (await maps.findById(mapId) === null) throw notFound("Map");
    return (await obstacles.findByMapId(mapId)).map(formatObstacle);
  }

  async function getObstacle(id) {
    validateUuid(id, "Obstacle id");
    const obstacle = await obstacles.findById(id);
    if (obstacle === null) throw notFound("Obstacle");
    return formatObstacle(obstacle);
  }

  async function updateObstacle(id, data) {
    validateUuid(id, "Obstacle id");
    const obstacle = await obstacles.findById(id);
    if (obstacle === null) throw notFound("Obstacle");
    const map = await maps.findById(obstacle.mapId);
    if (typeof data !== "object" || data === null || Array.isArray(data) ||
        (data.position !== undefined && (typeof data.position !== "object" || data.position === null || Array.isArray(data.position) || data.position.x === null || data.position.y === null)) ||
        data.size === null) throw badRequest("Obstacle data is invalid");
    const values = {
      position: {
        x: data.position?.x ?? obstacle.x,
        y: data.position?.y ?? obstacle.y
      },
      size: data.size ?? obstacle.size
    };
    validateObstacle(values, map);
    await validateSpace(map.id, values, obstacle.id);
    await obstacles.update(obstacle, { x: values.position.x, y: values.position.y, size: values.size });
    return formatObstacle(obstacle);
  }

  async function deleteObstacle(id) {
    validateUuid(id, "Obstacle id");
    const obstacle = await obstacles.findById(id);
    if (obstacle === null) throw notFound("Obstacle");
    await obstacles.remove(obstacle);
  }

  return { createObstacle, getObstaclesByMap, getObstacle, updateObstacle, deleteObstacle };
}

const obstacleService = makeObstacleService({ maps: mapRepository, obstacles: obstacleRepository, waypoints: waypointRepository });
export const createObstacle = obstacleService.createObstacle;
export const getObstaclesByMap = obstacleService.getObstaclesByMap;
export const getObstacle = obstacleService.getObstacle;
export const updateObstacle = obstacleService.updateObstacle;
export const deleteObstacle = obstacleService.deleteObstacle;
