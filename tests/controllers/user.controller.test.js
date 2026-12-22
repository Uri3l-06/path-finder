import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const service = {
  createUser: jest.fn(),
  getUser: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn()
};

jest.unstable_mockModule("../../src/services/user.service.js", function () {
  return service;
});

const { userController } = await import("../../src/controllers/user.controller.js");

describe("User controller", function () {
  const request = { body: { username: "user1" }, params: { id: "1" } };
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis()
  };
  const next = jest.fn();

  beforeEach(function () {
    jest.clearAllMocks();
  });

  test("creates a user", async function () {
    service.createUser.mockResolvedValue({ id: 1 });
    await userController.create(request, response, next);
    expect(service.createUser).toHaveBeenCalledWith(request.body);
  });

  test("gets a user", async function () {
    service.getUser.mockResolvedValue({ id: 1 });
    await userController.get(request, response, next);
    expect(service.getUser).toHaveBeenCalledWith("1");
  });

  test("updates a user", async function () {
    service.updateUser.mockResolvedValue({ id: 1 });
    await userController.update(request, response, next);
    expect(service.updateUser).toHaveBeenCalledWith("1", request.body);
  });

  test("deletes a user", async function () {
    service.deleteUser.mockResolvedValue();
    await userController.remove(request, response, next);
    expect(service.deleteUser).toHaveBeenCalledWith("1");
  });

  test("sends error to next", async function () {
    const error = new Error("User error");
    service.createUser.mockRejectedValue(error);
    await userController.create(request, response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
