import { describe, expect, jest, test } from "@jest/globals";
import { bfsStrategy } from "../../src/domain/pathfinding/bfs.strategy.js";
import { createStrategyRegistry } from "../../src/domain/pathfinding/strategy.registry.js";
import { createBlockedCells } from "../../src/domain/spatial.js";
import { UniqueConstraintError, ValidationError } from "sequelize";
import { errorHandler, notFoundHandler } from "../../src/middlewares/error.middleware.js";
import { requireCreatable, requireDeletable, requireReadable, requireUpdatable } from "../../src/repositories/contracts.js";
import { hasCyclicConnections, isValidPath } from "../../src/domain/map.validation.js";
import { validateUuid } from "../../src/domain/identifiers.js";

describe("SOLID infrastructure", function () {
  test("expands sized obstacles", function () {
    expect([...createBlockedCells([{ x: 1, y: 1, size: 2 }])]).toEqual([
      "1:1", "1:2", "2:1", "2:2"
    ]);
  });

  test("registers plugins without changing the registry", function () {
    const strategy = { name: "direct", findPath: jest.fn() };
    const registry = createStrategyRegistry().register(strategy);
    expect(registry.get("direct")).toBe(strategy);
    expect(() => registry.get("missing")).toThrow("not registered");
    expect(() => registry.register({})).toThrow("invalid");
  });

  test("BFS returns null when destination is unreachable", function () {
    expect(bfsStrategy.findPath(
      { width: 2, height: 2 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      new Set(["1:0", "0:1"])
    )).toBeNull();
  });

  test("validates UUIDs and map paths", function () {
    expect(() => validateUuid("3b47e69f-788d-4b19-b81b-0b4a2fd92799", "Map id")).not.toThrow();
    expect(() => validateUuid("1", "Map id")).toThrow("Map id format is invalid");
    expect(isValidPath(
      [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      [{ x: 1, y: 0 }]
    )).toBe(true);
    expect(isValidPath(
      [{ x: 0, y: 0 }, { x: 1, y: 1 }],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      []
    )).toBe(false);
    expect(isValidPath(
      [{ x: 1, y: 0 }, { x: 1, y: 1 }],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      []
    )).toBe(false);
    expect(isValidPath(
      [{ x: 0, y: 0 }, { x: 1, y: 0 }],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      []
    )).toBe(false);
    expect(isValidPath(
      [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      [{ x: 0, y: 1 }]
    )).toBe(false);
    expect(isValidPath(
      [],
      { width: 2, height: 2 },
      new Set(),
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      []
    )).toBe(false);
  });

  test("detects cyclic map connections", function () {
    expect(hasCyclicConnections([
      { source: "A", target: "B" },
      { source: "B", target: "A" }
    ])).toBe(true);
    expect(hasCyclicConnections([{ source: "A", target: "B" }])).toBe(false);
  });

  test("segregated contracts validate only required operations", function () {
    expect(() => requireReadable({ findById() {} })).not.toThrow();
    expect(() => requireCreatable({})).toThrow("create");
    expect(() => requireUpdatable({})).toThrow("update");
    expect(() => requireDeletable({})).toThrow("remove");
  });

  test("formats application errors and unknown routes", function () {
    const response = { status: jest.fn().mockReturnThis(), json: jest.fn(), headersSent: false };
    errorHandler({ status: 400, code: "BAD", message: "Invalid" }, {}, response, jest.fn());
    expect(response.json).toHaveBeenCalledWith({ error: { code: "BAD", message: "Invalid" } });
    notFoundHandler({ method: "GET", originalUrl: "/missing" }, response);
    expect(response.status).toHaveBeenLastCalledWith(404);
  });

  test("handles Sequelize and unexpected errors", function () {
    const response = { status: jest.fn().mockReturnThis(), json: jest.fn(), headersSent: false };
    errorHandler(new UniqueConstraintError({ message: "duplicate", errors: [] }), {}, response, jest.fn());
    expect(response.status).toHaveBeenLastCalledWith(409);
    errorHandler(new ValidationError("invalid"), {}, response, jest.fn());
    expect(response.status).toHaveBeenLastCalledWith(400);

    errorHandler(new Error("private"), {}, response, jest.fn());
    expect(response.json).toHaveBeenLastCalledWith({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" }
    });
  });

  test("delegates when headers were sent", function () {
    const error = new Error("late");
    const next = jest.fn();
    errorHandler(error, {}, { headersSent: true }, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
