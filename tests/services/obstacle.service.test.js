import { describe, expect, jest, test } from "@jest/globals";
import { makeObstacleService } from "../../src/services/obstacle.service.js";

const MAP_ID = "3b47e69f-788d-4b19-b81b-0b4a2fd92799";
const OBSTACLE_ID = "ec4a63bd-2b58-4381-96bb-5efd5adab3bd";

function setup(options = {}) {
  const record = { id: OBSTACLE_ID, mapId: MAP_ID, x: 0, y: 0, size: 1 };
  const dependencies = {
    maps: { findById: jest.fn().mockResolvedValue(options.map === undefined ? { id: MAP_ID, width: 5, height: 5 } : options.map) },
    obstacles: {
      findById: jest.fn().mockResolvedValue(options.record === undefined ? record : options.record),
      findByMapId: jest.fn().mockResolvedValue(options.existing ?? []),
      create: jest.fn(async (values) => ({ id: OBSTACLE_ID, ...values })),
      update: jest.fn(async (item, values) => Object.assign(item, values)),
      remove: jest.fn()
    },
    waypoints: { findByMapId: jest.fn().mockResolvedValue(options.waypoints ?? []) }
  };
  return { dependencies, service: makeObstacleService(dependencies) };
}

describe("Obstacle service", function () {
  test("creates, reads, updates and removes obstacles", async function () {
    const { service, dependencies } = setup();
    expect((await service.createObstacle({ mapId: MAP_ID, position: { x: 1, y: 1 }, size: 2 })).size).toBe(2);
    expect((await service.getObstacle(OBSTACLE_ID)).id).toBe(OBSTACLE_ID);
    expect((await service.getObstaclesByMap(MAP_ID))).toEqual([]);
    expect((await service.updateObstacle(OBSTACLE_ID, { position: { x: 2, y: 2 } })).position).toEqual({ x: 2, y: 2 });
    await service.deleteObstacle(OBSTACLE_ID);
    expect(dependencies.obstacles.remove).toHaveBeenCalled();
  });

  test("rejects overlaps with obstacles", async function () {
    const { service } = setup({ existing: [{ id: 3, x: 2, y: 2, size: 2 }] });
    await expect(service.createObstacle({ mapId: MAP_ID, position: { x: 1, y: 1 }, size: 2 }))
      .rejects.toMatchObject({ message: "Obstacle overlaps another obstacle" });
  });

  test("rejects overlaps with waypoints", async function () {
    const { service } = setup({ waypoints: [{ x: 2, y: 2 }] });
    await expect(service.createObstacle({ mapId: MAP_ID, position: { x: 1, y: 1 }, size: 2 }))
      .rejects.toMatchObject({ message: "Obstacle overlaps a waypoint" });
  });

  test("validates required and spatial data", async function () {
    const { service } = setup();
    await expect(service.createObstacle({})).rejects.toMatchObject({ message: "Map id is required" });
    await expect(service.createObstacle({ mapId: MAP_ID })).rejects.toMatchObject({ message: "Obstacle position is required" });
    await expect(service.createObstacle({ mapId: MAP_ID, position: { x: 4, y: 4 }, size: 2 }))
      .rejects.toMatchObject({ message: "Obstacle is outside the map" });
  });

  test("rejects malformed positions and updates with 400", async function () {
    const { service, dependencies } = setup();
    for (const position of [null, [], 3, { x: null, y: 1 }, { x: "1", y: 1 }]) {
      await expect(service.createObstacle({ ...{ mapId: MAP_ID, position: { x: 1, y: 1 }, size: 1 }, position }))
        .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    }
    for (const update of [null, [], { position: null }, { position: [] }, { position: { x: null } }]) {
      await expect(service.updateObstacle(OBSTACLE_ID, update))
        .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    }
    expect(dependencies.obstacles.create).not.toHaveBeenCalled();
    expect(dependencies.obstacles.update).not.toHaveBeenCalled();
  });

  test("reports missing map and obstacle", async function () {
    await expect(setup({ map: null }).service.createObstacle({ mapId: MAP_ID, position: { x: 0, y: 0 }, size: 1 }))
      .rejects.toMatchObject({ status: 404 });
    const service = setup({ record: null }).service;
    await expect(service.getObstacle(OBSTACLE_ID)).rejects.toMatchObject({ status: 404 });
    await expect(service.updateObstacle(OBSTACLE_ID, {})).rejects.toMatchObject({ status: 404 });
    await expect(service.deleteObstacle(OBSTACLE_ID)).rejects.toMatchObject({ status: 404 });
  });
});
