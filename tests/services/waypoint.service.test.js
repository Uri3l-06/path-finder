import { describe, expect, jest, test } from "@jest/globals";
import { makeWaypointService } from "../../src/services/waypoint.service.js";

const MAP_ID = "3b47e69f-788d-4b19-b81b-0b4a2fd92799";
const WAYPOINT_ID = "ec4a63bd-2b58-4381-96bb-5efd5adab3bd";

function setup(options = {}) {
  const record = { id: WAYPOINT_ID, mapId: MAP_ID, x: 0, y: 0, name: "Stop" };
  const dependencies = {
    maps: { findById: jest.fn().mockResolvedValue(options.map === undefined ? { id: MAP_ID, width: 4, height: 4 } : options.map) },
    obstacles: { findByMapId: jest.fn().mockResolvedValue(options.obstacles ?? []) },
    waypoints: {
      findById: jest.fn().mockResolvedValue(options.record === undefined ? record : options.record),
      findByMapId: jest.fn().mockResolvedValue([]),
      create: jest.fn(async (values) => ({ id: WAYPOINT_ID, ...values })),
      update: jest.fn(async (item, values) => Object.assign(item, values)),
      remove: jest.fn()
    }
  };
  return { dependencies, service: makeWaypointService(dependencies) };
}

describe("Waypoint service", function () {
  test("creates, reads, updates and removes waypoints", async function () {
    const { service, dependencies } = setup();
    expect((await service.createWaypoint({ mapId: MAP_ID, position: { x: 1, y: 1 }, name: " A " })).name).toBe("A");
    expect((await service.getWaypoint(WAYPOINT_ID)).id).toBe(WAYPOINT_ID);
    expect(await service.getWaypointsByMap(MAP_ID)).toEqual([]);
    expect((await service.updateWaypoint(WAYPOINT_ID, { name: "B" })).name).toBe("B");
    await service.deleteWaypoint(WAYPOINT_ID);
    expect(dependencies.waypoints.remove).toHaveBeenCalled();
  });

  test("rejects a waypoint on every cell of a sized obstacle", async function () {
    const { service } = setup({ obstacles: [{ x: 1, y: 1, size: 2 }] });
    await expect(service.createWaypoint({ mapId: MAP_ID, position: { x: 2, y: 2 }, name: "Stop" }))
      .rejects.toMatchObject({ message: "Waypoint is on an obstacle" });
  });

  test("validates required and spatial data", async function () {
    const { service } = setup();
    await expect(service.createWaypoint({})).rejects.toMatchObject({ message: "Map id is required" });
    await expect(service.createWaypoint({ mapId: MAP_ID })).rejects.toMatchObject({ message: "Waypoint position is required" });
    await expect(service.createWaypoint({ mapId: MAP_ID, position: { x: 4, y: 0 }, name: "Stop" }))
      .rejects.toMatchObject({ message: "Waypoint is outside the map" });
  });

  test("rejects malformed positions and updates with 400", async function () {
    const { service, dependencies } = setup();
    for (const position of [null, [], 3, { x: null, y: 1 }, { x: "1", y: 1 }]) {
      await expect(service.createWaypoint({ ...{ mapId: MAP_ID, position: { x: 1, y: 1 }, name: "Stop" }, position }))
        .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    }
    for (const update of [null, [], { position: null }, { position: [] }, { position: { x: null } }]) {
      await expect(service.updateWaypoint(WAYPOINT_ID, update))
        .rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    }
    expect(dependencies.waypoints.create).not.toHaveBeenCalled();
    expect(dependencies.waypoints.update).not.toHaveBeenCalled();
  });

  test("enforces the configured waypoint cap before writing", async function () {
    const { configuration } = await import("../../src/config/config.js");
    const { service, dependencies } = setup();
    dependencies.waypoints.findByMapId.mockResolvedValue(
      Array.from({ length: configuration.map.maxWaypoints }, (_, x) => ({ x, y: 0 }))
    );
    await expect(service.createWaypoint({ mapId: MAP_ID, position: { x: 1, y: 1 }, name: "Stop" }))
      .rejects.toMatchObject({ status: 400, message: "Map exceeds the maximum number of waypoints" });
    expect(dependencies.waypoints.create).not.toHaveBeenCalled();

    dependencies.waypoints.findByMapId.mockResolvedValue(
      Array.from({ length: configuration.map.maxWaypoints - 1 }, (_, x) => ({ x, y: 0 }))
    );
    await expect(service.createWaypoint({ mapId: MAP_ID, position: { x: 1, y: 1 }, name: "Stop" }))
      .resolves.toMatchObject({ name: "Stop" });
  });

  test("reports missing resources", async function () {
    await expect(setup({ map: null }).service.createWaypoint({ mapId: MAP_ID, position: { x: 0, y: 0 }, name: "A" }))
      .rejects.toMatchObject({ status: 404 });
    const service = setup({ record: null }).service;
    await expect(service.getWaypoint(WAYPOINT_ID)).rejects.toMatchObject({ status: 404 });
    await expect(service.updateWaypoint(WAYPOINT_ID, {})).rejects.toMatchObject({ status: 404 });
    await expect(service.deleteWaypoint(WAYPOINT_ID)).rejects.toMatchObject({ status: 404 });
  });
});
