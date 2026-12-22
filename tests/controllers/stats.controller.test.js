import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  getRequestStats: jest.fn(),
  getResponseTimeStats: jest.fn(),
  getStatusCodeStats: jest.fn(),
  getPopularEndpoint: jest.fn()
};

jest.unstable_mockModule("../../src/services/tracking.service.js", function () {
  return service;
});

const controllers = await import("../../src/controllers/stats.controller.js");

describe("Stats controller", function () {
  const response = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test.each([
    ["getRequestStats", "getRequestStats"],
    ["getResponseTimeStats", "getResponseTimeStats"],
    ["getStatusCodeStats", "getStatusCodeStats"],
    ["getPopularEndpoint", "getPopularEndpoint"]
  ])("returns statistics from %s", async function (controllerName, serviceName) {
    service[serviceName].mockResolvedValue({ value: 1 });
    await controllers[controllerName]({}, response, next);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ value: 1 });
  });

  test("sends errors to next", async function () {
    const error = new Error("database error");
    service.getRequestStats.mockRejectedValue(error);
    await controllers.getRequestStats({}, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
