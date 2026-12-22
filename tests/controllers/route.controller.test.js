import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  createRoute: jest.fn(),
  analyzeRoute: jest.fn(),
  getRoute: jest.fn(),
  updateRoute: jest.fn(),
  deleteRoute: jest.fn()
};

jest.unstable_mockModule("../../src/services/route.service.js", function () {
  return service;
});

const { analyzeRoute, routeController } = await import("../../src/controllers/route.controller.js");

describe("Route controller", function () {
  const request = { body: { map_id: 1 }, params: { id: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates a route", async function () {
    service.createRoute.mockResolvedValue({ id: 1 });
    await routeController.create(request, response, next);
    expect(service.createRoute).toHaveBeenCalledWith(request.body);
  });

  test("analyzes a route without creating it", async function () {
    service.analyzeRoute.mockResolvedValue({ valid: true });
    await analyzeRoute(request, response, next);
    expect(service.analyzeRoute).toHaveBeenCalledWith(request.body);
    expect(response.status).toHaveBeenCalledWith(200);
  });

  test("sends analysis errors to next", async function () {
    const error = new Error("Analysis error");
    service.analyzeRoute.mockRejectedValue(error);
    await analyzeRoute(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });

  test("gets a route", async function () {
    service.getRoute.mockResolvedValue({ id: 1 });
    await routeController.get(request, response, next);
    expect(service.getRoute).toHaveBeenCalledWith("1");
  });

  test("updates a route", async function () {
    service.updateRoute.mockResolvedValue({ id: 1 });
    await routeController.update(request, response, next);
    expect(service.updateRoute).toHaveBeenCalledWith("1", request.body);
  });

  test("deletes a route", async function () {
    service.deleteRoute.mockResolvedValue();
    await routeController.remove(request, response, next);
    expect(service.deleteRoute).toHaveBeenCalledWith("1");
  });

  test("sends error to next", async function () {
    const error = new Error("Route error");
    service.createRoute.mockRejectedValue(error);
    await routeController.create(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
