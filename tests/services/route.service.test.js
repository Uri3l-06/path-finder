import { describe, expect, jest, test } from "@jest/globals";
import { bfsStrategy } from "../../src/domain/pathfinding/bfs.strategy.js";
import { createStrategyRegistry } from "../../src/domain/pathfinding/strategy.registry.js";
import { makeRouteService } from "../../src/services/route.service.js";

const MAP_ID = "3b47e69f-788d-4b19-b81b-0b4a2fd92799";
const ROUTE_ID = "ec4a63bd-2b58-4381-96bb-5efd5adab3bd";

function createDependencies(options = {}) {
  const savedRoute = {
    id: ROUTE_ID,
    mapId: MAP_ID,
    startX: 0,
    startY: 0,
    destinationX: 2,
    destinationY: 0,
    optimizedPath: [],
    distance: 0,
    duration: 0,
    update: jest.fn(function (values) { Object.assign(this, values); }),
    destroy: jest.fn()
  };
  const dependencies = {
    maps: { findById: jest.fn().mockResolvedValue(options.map === undefined ? { id: MAP_ID, width: 4, height: 4 } : options.map) },
    obstacles: { findByMapId: jest.fn().mockResolvedValue(options.obstacles ?? []) },
    waypoints: {
      findByMapId: jest.fn().mockResolvedValue(
        options.waypoints ?? [{ id: ROUTE_ID, mapId: MAP_ID, x: 0, y: 0 }]
      )
    },
    routes: {
      create: jest.fn(async (values) => Object.assign(savedRoute, values)),
      findById: jest.fn().mockResolvedValue(options.route === undefined ? savedRoute : options.route),
      update: jest.fn((record, values) => record.update(values)),
      remove: jest.fn((record) => record.destroy())
    },
    strategyRegistry: createStrategyRegistry([bfsStrategy])
  };
  return { dependencies, savedRoute, service: makeRouteService(dependencies) };
}

const routeData = {
  mapId: MAP_ID,
  startPoint: { x: 0, y: 0 },
  destinationPoint: { x: 2, y: 0 }
};

describe("Route service", function () {
  test("creates a direct route", async function () {
    const { service, dependencies } = createDependencies();
    const result = await service.createRoute(routeData);
    expect(result.optimizedPath).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]);
    expect(result.distance).toBe(2);
    expect(dependencies.routes.create).toHaveBeenCalled();
  });

  test("respects the complete obstacle size", async function () {
    const { service } = createDependencies({
      obstacles: [{ id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 0, size: 2 }],
      waypoints: [{ id: ROUTE_ID, mapId: MAP_ID, x: 3, y: 0 }]
    });
    const result = await service.createRoute({ ...routeData, destinationPoint: { x: 3, y: 0 } });
    expect(result.optimizedPath).not.toContainEqual({ x: 1, y: 0 });
    expect(result.optimizedPath).not.toContainEqual({ x: 1, y: 1 });
  });

  test("passes all waypoints", async function () {
    const { service } = createDependencies({ waypoints: [{ id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 2 }] });
    expect((await service.createRoute(routeData)).optimizedPath).toContainEqual({ x: 1, y: 2 });
  });

  test("supports an injected pathfinding plugin", async function () {
    const plugin = {
      name: "custom",
      findPath: jest.fn((map, start, end, blockedCells, options) => (
        bfsStrategy.findPath(map, start, end, blockedCells, options)
      ))
    };
    const setup = createDependencies();
    setup.dependencies.strategyRegistry = createStrategyRegistry([plugin]);
    const service = makeRouteService(setup.dependencies);
    const result = await service.createRoute({ ...routeData, strategy: "custom" });
    expect(plugin.findPath).toHaveBeenCalled();
    expect(result.distance).toBe(2);
  });

  test("rejects a geometrically valid path with an incorrect destination", async function () {
    const plugin = {
      name: "incorrect-destination",
      findPath: jest.fn((map, start, end) => {
        if (start.x === end.x && start.y === end.y) return [start];
        return [start, { x: start.x + Math.sign(end.x - start.x), y: start.y }];
      })
    };
    const setup = createDependencies();
    setup.dependencies.strategyRegistry = createStrategyRegistry([plugin]);
    const service = makeRouteService(setup.dependencies);

    await expect(service.createRoute({ ...routeData, strategy: "incorrect-destination" }))
      .rejects.toMatchObject({ message: "Calculated route is invalid", status: 400 });
  });

  test.each([
    [{ ...routeData, startPoint: { x: -1, y: 0 } }, "Start point is outside the map"],
    [{ ...routeData, destinationPoint: { x: 4, y: 0 } }, "Destination point is outside the map"]
  ])("validates route positions", async function (data, message) {
    const { service } = createDependencies();
    await expect(service.createRoute(data)).rejects.toMatchObject({ message, status: 400 });
  });

  test("rejects blocked endpoints", async function () {
    const { service } = createDependencies({
      obstacles: [{ id: ROUTE_ID, mapId: MAP_ID, x: 0, y: 0, size: 1 }],
      waypoints: [{ id: ROUTE_ID, mapId: MAP_ID, x: 2, y: 0 }]
    });
    await expect(service.createRoute(routeData)).rejects.toMatchObject({ message: "Start point is on an obstacle" });
  });

  test("rejects a route without a path", async function () {
    const { service } = createDependencies({
      obstacles: [{ id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 0, size: 4 }],
      map: { id: MAP_ID, width: 4, height: 4 }
    });
    await expect(service.createRoute(routeData)).rejects.toMatchObject({ status: 400 });
  });

  test("gets, updates and deletes using the repository contract", async function () {
    const { service, dependencies } = createDependencies();
    expect((await service.getRoute(ROUTE_ID)).id).toBe(ROUTE_ID);
    expect((await service.updateRoute(ROUTE_ID, routeData)).distance).toBe(2);
    await service.deleteRoute(ROUTE_ID);
    expect(dependencies.routes.update).toHaveBeenCalled();
    expect(dependencies.routes.remove).toHaveBeenCalled();
  });

  test("reports missing resources", async function () {
    const missingMap = createDependencies({ map: null }).service;
    await expect(missingMap.createRoute(routeData)).rejects.toMatchObject({ message: "Map not found", status: 404 });
    const missingRoute = createDependencies({ route: null }).service;
    await expect(missingRoute.getRoute(ROUTE_ID)).rejects.toMatchObject({ message: "Route not found", status: 404 });
    await expect(missingRoute.updateRoute(ROUTE_ID, routeData)).rejects.toMatchObject({ status: 404 });
    await expect(missingRoute.deleteRoute(ROUTE_ID)).rejects.toMatchObject({ status: 404 });
  });

  test("handles equal start and destination points", async function () {
    const { service } = createDependencies();
    const result = await service.createRoute({
      ...routeData,
      destinationPoint: routeData.startPoint
    });
    expect(result.optimizedPath).toEqual([routeData.startPoint]);
    expect(result.distance).toBe(0);
  });

  test("rejects an invalid map id", async function () {
    const { service } = createDependencies();
    await expect(service.createRoute({ ...routeData, mapId: "invalid" }))
      .rejects.toMatchObject({ message: "Map id format is invalid" });
  });

  test("requires at least one valid waypoint", async function () {
    const noWaypoints = createDependencies({ waypoints: [] });
    await expect(noWaypoints.service.createRoute(routeData)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Map must contain at least one valid waypoint"
    });
    expect(noWaypoints.dependencies.routes.create).not.toHaveBeenCalled();
  });

  test("analyzes a route without saving it", async function () {
    const { service, dependencies } = createDependencies();
    const result = await service.analyzeRoute(routeData);

    expect(result).toMatchObject({
      valid: true,
      hasValidWaypoint: true,
      reachable: true,
      consideredAllRoutes: true,
      optimizationStrategy: "permutations",
      optimal: true
    });
    expect(dependencies.routes.create).not.toHaveBeenCalled();
  });

  test("reports unreachable waypoints without saving an analysis", async function () {
    const { service, dependencies } = createDependencies({
      map: { id: MAP_ID, width: 3, height: 3 },
      obstacles: [
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 0, size: 1 },
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 1, size: 1 },
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 2, size: 1 }
      ],
      waypoints: [{ id: ROUTE_ID, mapId: MAP_ID, x: 2, y: 1 }]
    });

    const result = await service.analyzeRoute({
      ...routeData,
      destinationPoint: { x: 0, y: 2 }
    });
    expect(result).toMatchObject({
      reachable: false,
      unreachablePoints: [{ x: 2, y: 1 }],
      consideredAllRoutes: false,
      optimizationStrategy: "none",
      optimal: false
    });
    expect(dependencies.routes.create).not.toHaveBeenCalled();
  });

  test("does not create a route with unreachable waypoints", async function () {
    const { service, dependencies } = createDependencies({
      map: { id: MAP_ID, width: 3, height: 3 },
      obstacles: [
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 0, size: 1 },
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 1, size: 1 },
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 2, size: 1 }
      ],
      waypoints: [{ id: ROUTE_ID, mapId: MAP_ID, x: 2, y: 1 }]
    });

    await expect(service.createRoute(routeData)).rejects.toMatchObject({
      message: "Some waypoints are unreachable",
      code: "VALIDATION_ERROR"
    });
    expect(dependencies.routes.create).not.toHaveBeenCalled();
  });

  test("uses the heuristic at the configured waypoint limit without claiming optimality", async function () {
    const { configuration } = await import("../../src/config/config.js");
    const waypoints = Array.from({ length: configuration.map.maxWaypoints }, (_, index) => ({
      id: ROUTE_ID, mapId: MAP_ID, x: index + 1, y: 0
    }));
    const { service } = createDependencies({
      map: { id: MAP_ID, width: waypoints.length + 2, height: 1 },
      waypoints
    });
    const result = await service.analyzeRoute({
      ...routeData,
      destinationPoint: { x: waypoints.length + 1, y: 0 }
    });
    expect(result).toMatchObject({
      reachable: true, consideredAllRoutes: false, optimal: false,
      optimizationStrategy: "nearest-neighbor"
    });
  }, 3000);

  test("rejects excessive waypoints before invoking pathfinding", async function () {
    const { configuration } = await import("../../src/config/config.js");
    const positions = Array.from({ length: configuration.map.maxWaypoints + 1 }, (_, index) => ({
      id: ROUTE_ID, mapId: MAP_ID, x: index, y: 0
    }));
    const { dependencies } = createDependencies({
      map: { id: MAP_ID, width: positions.length + 1, height: 1 },
      waypoints: positions
    });
    const findPath = jest.fn();
    dependencies.strategyRegistry = createStrategyRegistry([{ name: "instrumented", findPath }]);
    const service = makeRouteService(dependencies);
    await expect(service.analyzeRoute({ ...routeData, strategy: "instrumented" })).rejects.toMatchObject({
      status: 400, message: "Map exceeds the maximum number of waypoints"
    });
    expect(findPath).not.toHaveBeenCalled();
  });

  test("rejects the complete map when one waypoint is invalid", async function () {
    const { service } = createDependencies({
      waypoints: [
        { id: ROUTE_ID, mapId: MAP_ID, x: 1, y: 0 },
        { id: ROUTE_ID, mapId: MAP_ID, x: 5, y: 0 }
      ]
    });

    await expect(service.createRoute(routeData)).rejects.toMatchObject({
      message: "Map waypoint configuration is invalid"
    });
  });
});
