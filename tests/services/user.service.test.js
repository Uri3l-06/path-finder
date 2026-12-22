import { describe, expect, jest, test } from "@jest/globals";
import { makeUserService } from "../../src/services/user.service.js";

function setup(record = { id: 1, username: "user", email: "user@example.com" }) {
  const users = {
    create: jest.fn(async (values) => ({ id: 1, ...values })),
    findById: jest.fn().mockResolvedValue(record),
    update: jest.fn(async (user, values) => Object.assign(user, values)),
    remove: jest.fn()
  };
  return { users, service: makeUserService({ users }) };
}

describe("User service", function () {
  test("normalizes and creates a user", async function () {
    const { service, users } = setup();
    const result = await service.createUser({ username: " User ", email: "USER@Example.com " });
    expect(result).toMatchObject({ username: "User", email: "user@example.com" });
    expect(users.create).toHaveBeenCalledWith({ username: "User", email: "user@example.com" });
  });

  test("gets, updates and removes a user", async function () {
    const { service, users } = setup();
    expect((await service.getUser(1)).id).toBe(1);
    expect((await service.updateUser(1, { username: "new" })).username).toBe("new");
    await service.deleteUser(1);
    expect(users.remove).toHaveBeenCalled();
  });

  test("validates email and required data", async function () {
    const { service } = setup();
    await expect(service.createUser({ username: "", email: "invalid" }))
      .rejects.toMatchObject({ status: 400 });
  });

  test("rejects invalid update values before normalizing them", async function () {
    const { service, users } = setup();
    await expect(service.updateUser(1, { username: 3 }))
      .rejects.toMatchObject({ status: 400, message: "A valid username and email are required" });
    await expect(service.updateUser(1, { email: 3 }))
      .rejects.toMatchObject({ status: 400, message: "A valid username and email are required" });
    expect(users.update).not.toHaveBeenCalled();
  });

  test("reports a missing user in every operation", async function () {
    const { service } = setup(null);
    await expect(service.getUser(1)).rejects.toMatchObject({ status: 404 });
    await expect(service.updateUser(1, {})).rejects.toMatchObject({ status: 404 });
    await expect(service.deleteUser(1)).rejects.toMatchObject({ status: 404 });
  });
});
