import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  createObstacle: jest.fn(),
  getObstaclesByMap: jest.fn(),
  getObstacle: jest.fn(),
  updateObstacle: jest.fn(),
  deleteObstacle: jest.fn()
};

jest.unstable_mockModule("../../src/services/obstacle.service.js", function () {
  return service;
});

const { obstacleController } = await import(
  "../../src/controllers/obstacle.controller.js"
);

describe("Obstacle controller", function () {
  const request = { body: { position: { x: 1, y: 1 } }, params: { obstacleId: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates an obstacle", async function () {
    service.createObstacle.mockResolvedValue({ id: 1 });
    await obstacleController.create(request, response, next);
    expect(service.createObstacle).toHaveBeenCalledWith(request.body);
  });

  test("gets an obstacle", async function () {
    service.getObstacle.mockResolvedValue({ id: 1 });
    await obstacleController.get(request, response, next);
    expect(service.getObstacle).toHaveBeenCalledWith("1");
  });

  test("updates an obstacle", async function () {
    service.updateObstacle.mockResolvedValue({ id: 1 });
    await obstacleController.update(request, response, next);
    expect(service.updateObstacle).toHaveBeenCalledWith("1", request.body);
  });

  test("deletes an obstacle", async function () {
    service.deleteObstacle.mockResolvedValue();
    await obstacleController.remove(request, response, next);
    expect(service.deleteObstacle).toHaveBeenCalledWith("1");
  });

  test("sends error to next", async function () {
    const error = new Error("Obstacle error");
    service.createObstacle.mockRejectedValue(error);
    await obstacleController.create(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
