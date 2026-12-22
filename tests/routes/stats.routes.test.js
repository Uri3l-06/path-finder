import { describe, expect, jest, test } from "@jest/globals";

const controllers = {
  getRequestStats: jest.fn(),
  getResponseTimeStats: jest.fn(),
  getStatusCodeStats: jest.fn(),
  getPopularEndpoint: jest.fn()
};
const withTracking = jest.fn((controller) => controller);

jest.unstable_mockModule("../../src/controllers/stats.controller.js", function () {
  return controllers;
});
jest.unstable_mockModule("../../src/middlewares/tracking.middleware.js", function () {
  return { withTracking };
});

const { statsRoutes } = await import("../../src/routes/stats.routes.js");

describe("Stats routes", function () {
  test("registers four GET endpoints without tracking", function () {
    const routes = statsRoutes.stack.map((layer) => ({
      path: layer.route.path,
      methods: layer.route.methods,
      handler: layer.route.stack[0].handle
    }));

    expect(routes.map(({ path }) => path)).toEqual([
      "/requests",
      "/response-times",
      "/status-codes",
      "/popular-endpoints"
    ]);
    expect(routes.every(({ methods }) => methods.get)).toBe(true);
    expect(routes.map(({ handler }) => handler)).toEqual(Object.values(controllers));
    expect(withTracking).not.toHaveBeenCalled();
  });
});
