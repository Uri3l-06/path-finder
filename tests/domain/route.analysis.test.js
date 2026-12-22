import { describe, expect, jest, test } from "@jest/globals";
import {
  checkWaypointReachability,
  createMemoizedPathFinder,
  createWaypointOrders,
  filterValidWaypoints,
  findBestRoute
} from "../../src/domain/pathfinding/route.analysis.js";
import { bfsStrategy } from "../../src/domain/pathfinding/bfs.strategy.js";

const map = { id: "map-id", width: 5, height: 5 };

describe("Route analysis", function () {
  test("filters invalid and blocked waypoints", function () {
    const waypoints = [
      { mapId: "map-id", x: 1, y: 1 },
      { mapId: "other", x: 2, y: 2 },
      { mapId: "map-id", x: 5, y: 1 },
      { mapId: "map-id", x: 3, y: 3 }
    ];

    expect(filterValidWaypoints(map, waypoints, new Set(["3:3"]))).toEqual([
      { mapId: "map-id", x: 1, y: 1 }
    ]);
  });

  test("reports unreachable waypoints", function () {
    const findPath = jest.fn((start, destination) => destination.x === 2 ? null : [start, destination]);
    const result = checkWaypointReachability(
      { x: 0, y: 0 },
      [{ x: 1, y: 1 }, { x: 2, y: 2 }],
      findPath
    );

    expect(result).toEqual({ reachable: false, unreachablePoints: [{ x: 2, y: 2 }] });
  });

  test("memoizes repeated path searches", function () {
    const strategy = { findPath: jest.fn(() => [{ x: 0, y: 0 }, { x: 1, y: 0 }]) };
    const findPath = createMemoizedPathFinder(strategy, map, new Set());

    findPath({ x: 0, y: 0 }, { x: 1, y: 0 });
    findPath({ x: 0, y: 0 }, { x: 1, y: 0 });

    expect(strategy.findPath).toHaveBeenCalledTimes(1);
  });

  test("handles an irregular geometry with BFS", function () {
    const findPath = createMemoizedPathFinder(
      bfsStrategy,
      map,
      new Set(["1:0", "1:1", "1:2", "3:2", "3:3", "3:4"])
    );

    expect(findPath({ x: 0, y: 0 }, { x: 4, y: 4 })).not.toBeNull();
  });

  test("generates every waypoint order", function () {
    const orders = [...createWaypointOrders(["A", "B", "C"])];
    expect(orders).toHaveLength(6);
    expect(orders).toContainEqual(["A", "B", "C"]);
    expect(orders).toContainEqual(["C", "B", "A"]);
  });

  test("selects the shortest waypoint order", function () {
    const findPath = createMemoizedPathFinder(bfsStrategy, map, new Set());
    const result = findBestRoute(
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      [{ x: 3, y: 0 }, { x: 1, y: 0 }],
      findPath
    );

    expect(result.consideredAllRoutes).toBe(true);
    expect(result.routesCount).toBe(2);
    expect(result.path).toHaveLength(5);
  });

  test("uses nearest neighbor for more than eight waypoints", function () {
    const largeMap = { id: "map-id", width: 20, height: 20 };
    const waypoints = Array.from({ length: 9 }, (_, index) => ({ x: index + 1, y: 0 }));
    const findPath = createMemoizedPathFinder(bfsStrategy, largeMap, new Set());
    const result = findBestRoute(
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      waypoints,
      findPath
    );

    expect(result).toMatchObject({
      consideredAllRoutes: false,
      routesCount: 1,
      optimizationStrategy: "nearest-neighbor",
      optimal: false
    });
    expect(result.path).toHaveLength(11);
  });

  test("handles one hundred waypoints without permutations", function () {
    const waypoints = Array.from({ length: 100 }, (_, index) => ({ x: index + 1, y: 0 }));
    const findPath = createMemoizedPathFinder(
      bfsStrategy,
      { id: "map-id", width: 102, height: 2 },
      new Set()
    );
    const result = findBestRoute(
      { x: 0, y: 0 },
      { x: 101, y: 0 },
      waypoints,
      findPath
    );

    expect(result.optimizationStrategy).toBe("nearest-neighbor");
    expect(result.consideredAllRoutes).toBe(false);
    expect(result.path).toHaveLength(102);
  });
});
