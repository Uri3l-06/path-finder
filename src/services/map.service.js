import { areasOverlap, createBlockedCells, createPositionKey } from "../domain/spatial.js";
import { validateUuid } from "../domain/identifiers.js";
import { hasCyclicConnections } from "../domain/map.validation.js";
import { configuration } from "../config/config.js";
import { badRequest, notFound } from "../errors/app.error.js";
import { mapRepository, obstacleRepository, transactionManager, waypointRepository } from "../repositories/sequelize.repositories.js";

function validateMapPayload(data) {
  if (typeof data !== "object" || data === null || Array.isArray(data) ||
      (data.dimensions !== undefined && (typeof data.dimensions !== "object" || data.dimensions === null || Array.isArray(data.dimensions))) ||
      data.dimensions?.width === null || data.dimensions?.height === null || data.name === null) {
    throw badRequest("Map data is invalid");
  }
}

function readDimensions(data, currentMap) {
  return {
    width: data?.dimensions?.width ?? currentMap?.width,
    height: data?.dimensions?.height ?? currentMap?.height
  };
}

function validateMap(data, dimensions) {
  validateMapPayload(data);
  if (typeof data?.name !== "string" || data.name.trim() === "") {
    throw badRequest("Map name is required");
  }
  if (
    Number.isInteger(dimensions.width) === false || dimensions.width <= 0 ||
    Number.isInteger(dimensions.height) === false || dimensions.height <= 0 ||
    dimensions.width > configuration.map.maxWidth ||
    dimensions.height > configuration.map.maxHeight
  ) {
    throw badRequest("Map dimensions are invalid");
  }

  if (data.connections !== undefined) {
    if (Array.isArray(data.connections) === false) {
      throw badRequest("Map connections must be an array");
    }

    const invalidConnection = data.connections.some((connection) => (
      typeof connection !== "object" || connection === null || Array.isArray(connection) ||
      typeof connection.source !== "string" || connection.source.trim() === "" ||
      typeof connection.target !== "string" || connection.target.trim() === ""
    ));

    if (invalidConnection) throw badRequest("Map connection is invalid");
    if (hasCyclicConnections(data.connections)) throw badRequest("Map connections have a cycle");
  }
}

function readObstacles(obstacles = [], dimensions) {
  if (Array.isArray(obstacles) === false) throw badRequest("Obstacles must be an array");
  const values = obstacles.map((obstacle) => {
    if (typeof obstacle !== "object" || obstacle === null || Array.isArray(obstacle)) {
      throw badRequest("Obstacle position is invalid");
    }
    if (obstacle.size === null) throw badRequest("Obstacle position is invalid");
    return {
      x: obstacle.x,
      y: obstacle.y,
      size: obstacle.size ?? 1
    };
  });

  for (const obstacle of values) {
    if (
      Number.isInteger(obstacle.x) === false || obstacle.x < 0 ||
      Number.isInteger(obstacle.y) === false || obstacle.y < 0 ||
      Number.isInteger(obstacle.size) === false || obstacle.size <= 0 ||
      obstacle.x + obstacle.size > dimensions.width ||
      obstacle.y + obstacle.size > dimensions.height
    ) {
      throw badRequest("Obstacle position is invalid");
    }
  }

  values.forEach((obstacle, index) => {
    if (values.slice(index + 1).some((other) => areasOverlap(obstacle, other))) {
      throw badRequest("Obstacles overlap");
    }
  });
  return values;
}

function formatMap(map) {
  return {
    id: map.id,
    name: map.name,
    dimensions: { width: map.width, height: map.height },
    obstacles: (map.obstacles ?? []).map(({ x, y, size }) => ({ x, y, size }))
  };
}

export function makeMapService({ maps, obstacles, waypoints, transactions }) {
  async function createMap(data) {
    return transactions.run(async (transaction) => {
      const dimensions = readDimensions(data);
      validateMap(data, dimensions);
      const mapObstacles = readObstacles(data.obstacles, dimensions);
      const map = await maps.create({ name: data.name.trim(), ...dimensions }, { transaction });

      if (mapObstacles.length > 0) {
        await obstacles.createMany(mapObstacles.map((item) => ({ ...item, mapId: map.id })), { transaction });
      }
      map.obstacles = mapObstacles;
      return formatMap(map);
    });
  }

  async function getMap(id) {
    validateUuid(id, "Map id");
    const map = await maps.findWithObstacles(id);
    if (map === null) throw notFound("Map");
    return formatMap(map);
  }

  async function updateMap(id, data) {
    validateUuid(id, "Map id");
    return transactions.run(async (transaction) => {
      const map = await maps.findById(id, { transaction });
      if (map === null) throw notFound("Map");
      validateMapPayload(data);
      const dimensions = readDimensions(data, map);
      const name = data?.name ?? map.name;
      const isResize = dimensions.width !== map.width || dimensions.height !== map.height;
      validateMap({ name }, dimensions);
      let mapObstacles;
      let currentWaypoints = [];

      if (data?.obstacles === undefined) {
        if (isResize) {
          const [currentObstacles, foundWaypoints] = await Promise.all([
            obstacles.findByMapId(map.id, { transaction }),
            waypoints.findByMapId(map.id, { transaction })
          ]);
          readObstacles(currentObstacles, dimensions);
          currentWaypoints = foundWaypoints;
        }
      } else {
        mapObstacles = readObstacles(data.obstacles, dimensions);
        currentWaypoints = await waypoints.findByMapId(map.id, { transaction });
      }

      if (isResize && currentWaypoints.some(({ x, y }) => x >= dimensions.width || y >= dimensions.height)) {
        throw badRequest("Map dimensions leave waypoints outside the map");
      }

      if (mapObstacles !== undefined) {
        const blockedCells = createBlockedCells(mapObstacles);
        if (currentWaypoints.some((waypoint) => blockedCells.has(createPositionKey(waypoint)))) {
          throw badRequest("Obstacle overlaps a waypoint");
        }
      }

      await maps.update(map, { name: name.trim(), ...dimensions }, { transaction });
      if (mapObstacles !== undefined) {
        await obstacles.removeByMapId(map.id, { transaction });
        if (mapObstacles.length > 0) {
          await obstacles.createMany(mapObstacles.map((item) => ({ ...item, mapId: map.id })), { transaction });
        }
      }

      return formatMap(await maps.findWithObstacles(map.id, { transaction }));
    });
  }

  async function deleteMap(id) {
    validateUuid(id, "Map id");
    const map = await maps.findById(id);
    if (map === null) throw notFound("Map");
    await maps.remove(map);
  }

  return { createMap, getMap, updateMap, deleteMap };
}

const mapService = makeMapService({ maps: mapRepository, obstacles: obstacleRepository, waypoints: waypointRepository, transactions: transactionManager });
export const createMap = mapService.createMap;
export const getMap = mapService.getMap;
export const updateMap = mapService.updateMap;
export const deleteMap = mapService.deleteMap;
