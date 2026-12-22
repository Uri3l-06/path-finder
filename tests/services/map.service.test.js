import { describe, expect, jest, test } from "@jest/globals";
import { makeMapService } from "../../src/services/map.service.js";

const MAP_ID = "3b47e69f-788d-4b19-b81b-0b4a2fd92799";

function setup(options = {}) {
  const map = { id: MAP_ID, name: "Map", width: 4, height: 4 };
  const dependencies = {
    maps: {
      create: jest.fn(async (values) => ({ id: MAP_ID, ...values })),
      findById: jest.fn().mockResolvedValue(options.map === undefined ? map : options.map),
      findWithObstacles: jest.fn().mockResolvedValue(options.withObstacles === undefined ? { ...map, obstacles: [] } : options.withObstacles),
      update: jest.fn(async (item, values) => Object.assign(item, values)),
      remove: jest.fn()
    },
    obstacles: {
      createMany: jest.fn(),
      findByMapId: jest.fn().mockResolvedValue(options.obstacles ?? []),
      removeByMapId: jest.fn()
    },
    waypoints: { findByMapId: jest.fn().mockResolvedValue(options.waypoints ?? []) },
    transactions: { run: jest.fn((work) => work({ id: "transaction" })) }
  };
  return { dependencies, service: makeMapService(dependencies) };
}

describe("Map service", function () {
  test("creates a map with sized obstacles", async function () {
    const { service, dependencies } = setup();
    const result = await service.createMap({
      name: " Map ", dimensions: { width: 4, height: 4 }, obstacles: [{ x: 1, y: 1, size: 2 }]
    });
    expect(result.obstacles).toEqual([{ x: 1, y: 1, size: 2 }]);
    expect(dependencies.obstacles.createMany).toHaveBeenCalled();
  });

  test("accepts transient valid connections without persisting them", async function () {
    const { service, dependencies } = setup();
    const result = await service.createMap({
      name: "Map",
      dimensions: { width: 4, height: 4 },
      connections: [{ source: "A", target: "B" }]
    });

    expect(result.connections).toBeUndefined();
    expect(dependencies.maps.create).toHaveBeenCalledWith(
      { name: "Map", width: 4, height: 4 },
      { transaction: { id: "transaction" } }
    );
  });

  test("gets, updates and deletes a map", async function () {
    const setupData = setup({ withObstacles: { id: MAP_ID, name: "New", width: 4, height: 4, obstacles: [] } });
    expect((await setupData.service.getMap(MAP_ID)).name).toBe("New");
    expect((await setupData.service.updateMap(MAP_ID, { name: "New", obstacles: [] })).name).toBe("New");
    await setupData.service.deleteMap(MAP_ID);
    expect(setupData.dependencies.maps.remove).toHaveBeenCalled();
  });

  test("updates a name without loading existing children", async function () {
    const { service, dependencies } = setup({ obstacles: [{ x: 3, y: 3, size: 1 }] });

    await expect(service.updateMap(MAP_ID, { name: "Renamed" })).resolves.toBeDefined();
    expect(dependencies.maps.update).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ name: "Renamed" }), expect.anything());
    expect(dependencies.obstacles.findByMapId).not.toHaveBeenCalled();
    expect(dependencies.waypoints.findByMapId).not.toHaveBeenCalled();
  });

  test("accepts unchanged explicit dimensions without revalidating children", async function () {
    const { service, dependencies } = setup({ obstacles: [{ position: { x: 3, y: 3 }, size: 1 }] });

    await expect(service.updateMap(MAP_ID, {
      name: "Renamed",
      dimensions: { width: 4, height: 4 }
    })).resolves.toBeDefined();
    expect(dependencies.maps.update).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ name: "Renamed", width: 4, height: 4 }), expect.anything());
    expect(dependencies.obstacles.findByMapId).not.toHaveBeenCalled();
    expect(dependencies.waypoints.findByMapId).not.toHaveBeenCalled();
  });

  test("validates existing children when dimensions change", async function () {
    const { service, dependencies } = setup({ obstacles: [{ x: 3, y: 3, size: 1 }] });

    await expect(service.updateMap(MAP_ID, { dimensions: { width: 5, height: 5 } }))
      .resolves.toMatchObject({ name: "Map" });
    expect(dependencies.obstacles.findByMapId).toHaveBeenCalled();
    expect(dependencies.waypoints.findByMapId).toHaveBeenCalled();
  });

  test("expands a map with Sequelize-style obstacles", async function () {
    const obstacle = {};
    Object.defineProperties(obstacle, {
      x: { get: () => 17 },
      y: { get: () => 4 },
      size: { get: () => 1 }
    });
    const { service, dependencies } = setup({
      map: { id: MAP_ID, name: "Map", width: 20, height: 20 },
      obstacles: [obstacle]
    });

    await expect(service.updateMap(MAP_ID, {
      dimensions: { width: 23, height: 23 }
    })).resolves.toBeDefined();
    expect({ ...obstacle }).toEqual({});
    expect(dependencies.maps.update).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ width: 23, height: 23 }),
      expect.anything()
    );
  });

  test("prevents overlapping and invalid obstacles", async function () {
    const { service } = setup();
    await expect(service.createMap({
      name: "Map", dimensions: { width: 4, height: 4 },
      obstacles: [{ x: 0, y: 0, size: 2 }, { x: 1, y: 1, size: 1 }]
    })).rejects.toMatchObject({ message: "Obstacles overlap" });
    await expect(service.createMap({ name: "Map", dimensions: { width: 0, height: 4 } }))
      .rejects.toMatchObject({ message: "Map dimensions are invalid" });
  });

  test("prevents resize that leaves children outside", async function () {
    const obstacles = setup({ obstacles: [{ x: 3, y: 3, size: 1 }] }).service;
    await expect(obstacles.updateMap(MAP_ID, { dimensions: { width: 2, height: 2 } }))
      .rejects.toMatchObject({ message: "Obstacle position is invalid" });
    const waypoints = setup({ waypoints: [{ x: 3, y: 3 }] }).service;
    await expect(waypoints.updateMap(MAP_ID, { dimensions: { width: 2, height: 2 } }))
      .rejects.toMatchObject({ message: "Map dimensions leave waypoints outside the map" });

    const replacing = setup({ waypoints: [{ x: 3, y: 3 }] });
    await expect(replacing.service.updateMap(MAP_ID, {
      dimensions: { width: 2, height: 2 },
      obstacles: []
    })).rejects.toMatchObject({ message: "Map dimensions leave waypoints outside the map" });
    expect(replacing.dependencies.obstacles.removeByMapId).not.toHaveBeenCalled();
    expect(replacing.dependencies.obstacles.createMany).not.toHaveBeenCalled();
  });

  test("prevents replacing obstacles when they cover an existing waypoint", async function () {
    const { service, dependencies } = setup({ waypoints: [{ x: 2, y: 2 }] });

    await expect(service.updateMap(MAP_ID, {
      obstacles: [{ x: 1, y: 1, size: 2 }]
    })).rejects.toMatchObject({
      status: 400,
      message: "Obstacle overlaps a waypoint"
    });

    expect(dependencies.obstacles.removeByMapId).not.toHaveBeenCalled();
    expect(dependencies.obstacles.createMany).not.toHaveBeenCalled();
  });

  test("replaces obstacles without resizing", async function () {
    const { service, dependencies } = setup();

    await service.updateMap(MAP_ID, { obstacles: [{ x: 1, y: 1, size: 1 }] });
    expect(dependencies.obstacles.removeByMapId).toHaveBeenCalled();
    expect(dependencies.obstacles.createMany).toHaveBeenCalled();
  });

  test("rejects invalid explicit obstacle replacements", async function () {
    const { service } = setup();

    await expect(service.updateMap(MAP_ID, {
      obstacles: [{ x: 4, y: 1, size: 1 }]
    })).rejects.toMatchObject({ message: "Obstacle position is invalid" });
  });

  test.each([
    { connections: [null] },
    { connections: [[]] },
    { obstacles: [null] },
    { obstacles: [[]] },
    { obstacles: [{ x: 0, y: 0, size: null }] },
    { dimensions: null }
  ])("rejects malformed nested map input with 400: %j", async function (input) {
    const { service, dependencies } = setup();
    await expect(service.createMap({
      name: "Map", dimensions: { width: 4, height: 4 }, ...input
    })).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
    expect(dependencies.maps.create).not.toHaveBeenCalled();
  });

  test("rejects malformed map update bodies with 400", async function () {
    const { service } = setup();
    for (const body of [null, [], { dimensions: null }, { name: null }, { obstacles: [null] }]) {
      await expect(service.updateMap(MAP_ID, body)).rejects.toMatchObject({ status: 400 });
    }
  });

  test("reports missing maps", async function () {
    await expect(setup({ withObstacles: null }).service.getMap(MAP_ID)).rejects.toMatchObject({ status: 404 });
    await expect(setup({ map: null }).service.updateMap(MAP_ID, {})).rejects.toMatchObject({ status: 404 });
    await expect(setup({ map: null }).service.deleteMap(MAP_ID)).rejects.toMatchObject({ status: 404 });
  });

  test("validates map ids, limits and cyclic connections", async function () {
    const { service } = setup();
    await expect(service.getMap("invalid")).rejects.toMatchObject({ message: "Map id format is invalid" });
    await expect(service.createMap({ name: "Map", dimensions: { width: 201, height: 4 } }))
      .rejects.toMatchObject({ message: "Map dimensions are invalid" });
    await expect(service.createMap({
      name: "Map",
      dimensions: { width: 4, height: 4 },
      connections: [{ source: "A", target: "B" }, { source: "B", target: "A" }]
    })).rejects.toMatchObject({ message: "Map connections have a cycle" });
  });
});
