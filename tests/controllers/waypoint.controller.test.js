import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  createWaypoint: jest.fn(),
  getWaypointsByMap: jest.fn(),
  getWaypoint: jest.fn(),
  updateWaypoint: jest.fn(),
  deleteWaypoint: jest.fn()
};

jest.unstable_mockModule("../../src/services/waypoint.service.js", function () {
  return service;
});

const { waypointController } = await import(
  "../../src/controllers/waypoint.controller.js"
);

describe("Waypoint controller", function () {
  const request = { body: { name: "Stop 1" }, params: { waypointId: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates a waypoint", async function () {
    service.createWaypoint.mockResolvedValue({ id: 1 });
    await waypointController.create(request, response, next);
    expect(service.createWaypoint).toHaveBeenCalledWith(request.body);
  });

  test("gets a waypoint", async function () {
    service.getWaypoint.mockResolvedValue({ id: 1 });
    await waypointController.get(request, response, next);
    expect(service.getWaypoint).toHaveBeenCalledWith("1");
  });

  test("updates a waypoint", async function () {
    service.updateWaypoint.mockResolvedValue({ id: 1 });
    await waypointController.update(request, response, next);
    expect(service.updateWaypoint).toHaveBeenCalledWith("1", request.body);
  });

  test("deletes a waypoint", async function () {
    service.deleteWaypoint.mockResolvedValue();
    await waypointController.remove(request, response, next);
    expect(service.deleteWaypoint).toHaveBeenCalledWith("1");
  });

  test("sends error to next", async function () {
    const error = new Error("Waypoint error");
    service.createWaypoint.mockRejectedValue(error);
    await waypointController.create(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
