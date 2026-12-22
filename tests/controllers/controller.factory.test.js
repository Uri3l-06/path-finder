import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { makeController } from "../../src/controllers/controller.factory.js";

describe("Controller factory", function () {
  const service = {
    create: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
    remove: jest.fn()
  };
  const request = { body: { name: "Test" }, params: { id: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();
  const controller = makeController(service);

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates a resource", async function () {
    service.create.mockResolvedValue({ id: 1 });

    await controller.create(request, response, next);

    expect(service.create).toHaveBeenCalledWith(request.body);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith({ id: 1 });
  });

  test("gets a resource", async function () {
    service.get.mockResolvedValue({ id: 1 });

    await controller.get(request, response, next);

    expect(service.get).toHaveBeenCalledWith("1");
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ id: 1 });
  });

  test("updates a resource", async function () {
    service.update.mockResolvedValue({ id: 1, name: "Test" });

    await controller.update(request, response, next);

    expect(service.update).toHaveBeenCalledWith("1", request.body);
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ id: 1, name: "Test" });
  });

  test("deletes a resource", async function () {
    service.remove.mockResolvedValue();

    await controller.remove(request, response, next);

    expect(service.remove).toHaveBeenCalledWith("1");
    expect(response.status).toHaveBeenCalledWith(204);
    expect(response.send).toHaveBeenCalled();
  });

  test("sends error to next", async function () {
    const error = new Error("Service error");
    service.create.mockRejectedValue(error);

    await controller.create(request, response, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
