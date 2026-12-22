import { createBlockedCells, createPositionKey } from "../domain/spatial.js";
import { validateUuid } from "../domain/identifiers.js";
import { badRequest, notFound } from "../errors/app.error.js";
import { configuration } from "../config/config.js";
import { mapRepository, obstacleRepository, waypointRepository } from "../repositories/sequelize.repositories.js";

function validateWaypoint(values, map) {
  const nameIsValid = typeof values.name === "string" && values.name.trim() !== "";
  if (typeof values.position !== "object" || values.position === null || Array.isArray(values.position)) {
    throw badRequest("Waypoint data is invalid");
  }
  const { x, y } = values.position;
  if (nameIsValid === false || Number.isInteger(x) === false || x < 0 || Number.isInteger(y) === false || y < 0) {
    throw badRequest("Waypoint data is invalid");
  }
  if (x >= map.width || y >= map.height) throw badRequest("Waypoint is outside the map");
}

function formatWaypoint(waypoint) {
  return {
    id: waypoint.id,
    mapId: waypoint.mapId,
    position: { x: waypoint.x, y: waypoint.y },
    name: waypoint.name
  };
}

export function makeWaypointService({ maps, obstacles, waypoints }) {
  async function validateSpace(mapId, position) {
    const blockedCells = createBlockedCells(await obstacles.findByMapId(mapId));
    if (blockedCells.has(createPositionKey(position))) {
      throw badRequest("Waypoint is on an obstacle");
    }
  }

  async function createWaypoint(data) {
    if (data?.mapId === undefined) throw badRequest("Map id is required");
    validateUuid(data.mapId, "Map id");
    if (data.position === undefined) throw badRequest("Waypoint position is required");
    const map = await maps.findById(data.mapId);
    if (map === null) throw notFound("Map");
    const values = { position: data.position, name: data.name };
    validateWaypoint(values, map);
    const existing = await waypoints.findByMapId(map.id);
    if (existing.length >= configuration.map.maxWaypoints) {
      throw badRequest("Map exceeds the maximum number of waypoints");
    }
    await validateSpace(map.id, values.position);
    return formatWaypoint(await waypoints.create({
      mapId: map.id,
      x: values.position.x,
      y: values.position.y,
      name: values.name.trim()
    }));
  }

  async function getWaypointsByMap(mapId) {
    validateUuid(mapId, "Map id");
    if (await maps.findById(mapId) === null) throw notFound("Map");
    return (await waypoints.findByMapId(mapId)).map(formatWaypoint);
  }

  async function getWaypoint(id) {
    validateUuid(id, "Waypoint id");
    const waypoint = await waypoints.findById(id);
    if (waypoint === null) throw notFound("Waypoint");
    return formatWaypoint(waypoint);
  }

  async function updateWaypoint(id, data) {
    validateUuid(id, "Waypoint id");
    const waypoint = await waypoints.findById(id);
    if (waypoint === null) throw notFound("Waypoint");
    const map = await maps.findById(waypoint.mapId);
    if (typeof data !== "object" || data === null || Array.isArray(data) ||
        (data.position !== undefined && (typeof data.position !== "object" || data.position === null || Array.isArray(data.position) || data.position.x === null || data.position.y === null)) ||
        data.name === null) throw badRequest("Waypoint data is invalid");
    const values = {
      position: { x: data.position?.x ?? waypoint.x, y: data.position?.y ?? waypoint.y },
      name: data.name ?? waypoint.name
    };
    validateWaypoint(values, map);
    await validateSpace(map.id, values.position);
    await waypoints.update(waypoint, { x: values.position.x, y: values.position.y, name: values.name.trim() });
    return formatWaypoint(waypoint);
  }

  async function deleteWaypoint(id) {
    validateUuid(id, "Waypoint id");
    const waypoint = await waypoints.findById(id);
    if (waypoint === null) throw notFound("Waypoint");
    await waypoints.remove(waypoint);
  }

  return { createWaypoint, getWaypointsByMap, getWaypoint, updateWaypoint, deleteWaypoint };
}

const waypointService = makeWaypointService({ maps: mapRepository, obstacles: obstacleRepository, waypoints: waypointRepository });
export const createWaypoint = waypointService.createWaypoint;
export const getWaypointsByMap = waypointService.getWaypointsByMap;
export const getWaypoint = waypointService.getWaypoint;
export const updateWaypoint = waypointService.updateWaypoint;
export const deleteWaypoint = waypointService.deleteWaypoint;
