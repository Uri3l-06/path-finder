import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const recordRequest = jest.fn();
const logger = { error: jest.fn() };

jest.unstable_mockModule("../../src/services/tracking.service.js", function () {
  return { recordRequest };
});
jest.unstable_mockModule("../../src/config/logger.js", function () {
  return { logger };
});

const { withTracking } = await import("../../src/middlewares/tracking.middleware.js");

function createResponse(statusCode = 200) {
  const response = new EventEmitter();
  response.statusCode = statusCode;
  return response;
}

describe("Tracking middleware", function () {
  beforeEach(function () {
    jest.clearAllMocks();
    recordRequest.mockResolvedValue(undefined);
  });

  test("keeps the async controller result and tracks the response", async function () {
    const controller = jest.fn().mockResolvedValue("result");
    const request = { baseUrl: "/api/maps", route: { path: "/:id" }, method: "GET" };
    const response = createResponse(200);
    const tracked = withTracking(controller);

    await expect(tracked(request, response, jest.fn())).resolves.toBe("result");
    response.emit("finish");

    expect(recordRequest).toHaveBeenCalledWith(expect.objectContaining({
      endpointAccess: "/api/maps/:id",
      requestMethod: "GET",
      statusCode: 200,
      userId: null
    }));
  });

  test("normalizes root and nested UUID routes", function () {
    const controller = jest.fn();
    const rootResponse = createResponse(201);
    withTracking(controller)(
      { baseUrl: "/api/users", route: { path: "/" }, method: "POST" },
      rootResponse,
      jest.fn()
    );
    rootResponse.emit("finish");

    const nestedResponse = createResponse(200);
    withTracking(controller)(
      { baseUrl: "/api/maps", route: { path: "/:mapId/obstacles" }, method: "GET" },
      nestedResponse,
      jest.fn()
    );
    nestedResponse.emit("finish");

    expect(recordRequest).toHaveBeenNthCalledWith(1, expect.objectContaining({
      endpointAccess: "/api/users"
    }));
    expect(recordRequest).toHaveBeenNthCalledWith(2, expect.objectContaining({
      endpointAccess: "/api/maps/:mapId/obstacles"
    }));
  });

  test("tracks a 404 returned by a valid controller route", function () {
    const error = { status: 404, message: "User not found" };
    const response = createResponse();
    const next = jest.fn(function () {
      response.statusCode = 404;
    });
    const controller = jest.fn((request, response, next) => next(error));

    withTracking(controller)(
      { baseUrl: "/api/users", route: { path: "/:id" }, method: "GET" },
      response,
      next
    );
    response.emit("finish");

    expect(next).toHaveBeenCalledWith(error);
    expect(recordRequest).toHaveBeenCalledWith(expect.objectContaining({
      endpointAccess: "/api/users/:id",
      statusCode: 404
    }));
  });

  test("uses the current logger when tracking cannot be saved", async function () {
    const error = new Error("database error");
    recordRequest.mockRejectedValue(error);
    const response = createResponse(500);

    withTracking(jest.fn())(
      { baseUrl: "/api/routes", route: { path: "/:id" }, method: "PUT" },
      response,
      jest.fn()
    );
    response.emit("finish");
    await new Promise((resolve) => setImmediate(resolve));

    expect(logger.error).toHaveBeenCalledWith("Could not save API tracking", { error });
  });
});
