import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  createMap: jest.fn(),
  getMap: jest.fn(),
  updateMap: jest.fn(),
  deleteMap: jest.fn()
};

jest.unstable_mockModule("../../src/services/map.service.js", function () {
  return service;
});

const { mapController } = await import("../../src/controllers/map.controller.js");

describe("Map controller", function () {
  const request = { body: { name: "Map 1" }, params: { id: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates a map", async function () {
    service.createMap.mockResolvedValue({ id: 1 });
    await mapController.create(request, response, next);
    expect(service.createMap).toHaveBeenCalledWith(request.body);
  });

  test("gets a map", async function () {
    service.getMap.mockResolvedValue({ id: 1 });
    await mapController.get(request, response, next);
    expect(service.getMap).toHaveBeenCalledWith("1");
  });

  test("updates a map", async function () {
    service.updateMap.mockResolvedValue({ id: 1 });
    await mapController.update(request, response, next);
    expect(service.updateMap).toHaveBeenCalledWith("1", request.body);
  });

  test("deletes a map", async function () {
    service.deleteMap.mockResolvedValue();
    await mapController.remove(request, response, next);
    expect(service.deleteMap).toHaveBeenCalledWith("1");
  });

  test("sends error to next", async function () {
    const error = new Error("Map error");
    service.createMap.mockRejectedValue(error);
    await mapController.create(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
