import { badRequest, notFound } from "../errors/app.error.js";
import {
  requireCreatable,
  requireDeletable,
  requireReadable,
  requireUpdatable
} from "../repositories/contracts.js";
import { userRepository } from "../repositories/sequelize.repositories.js";

function validateUser(data) {
  const usernameIsValid =
    typeof data?.username === "string" && data.username.trim() !== "";
  const emailIsValid =
    typeof data?.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim());

  if (usernameIsValid === false || emailIsValid === false) {
    throw badRequest("A valid username and email are required");
  }
}

function formatUser(user) {
  return { id: user.id, username: user.username, email: user.email };
}

export function makeUserService({ users }) {
  requireReadable(users);
  requireCreatable(users);
  requireUpdatable(users);
  requireDeletable(users);

  async function createUser(data) {
    validateUser(data);
    const values = {
      username: data.username.trim(),
      email: data.email.trim().toLowerCase()
    };
    return formatUser(await users.create(values));
  }

  async function getUser(id) {
    const user = await users.findById(id);
    if (user === null) throw notFound("User");
    return formatUser(user);
  }

  async function updateUser(id, data) {
    const user = await users.findById(id);
    if (user === null) throw notFound("User");

    const candidate = {
      username: data?.username ?? user.username,
      email: data?.email ?? user.email
    };
    validateUser(candidate);
    const values = {
      username: candidate.username.trim(),
      email: candidate.email.trim().toLowerCase()
    };
    await users.update(user, values);
    return formatUser(user);
  }

  async function deleteUser(id) {
    const user = await users.findById(id);
    if (user === null) throw notFound("User");
    await users.remove(user);
  }

  return { createUser, getUser, updateUser, deleteUser };
}

const userService = makeUserService({ users: userRepository });
export const createUser = userService.createUser;
export const getUser = userService.getUser;
export const updateUser = userService.updateUser;
export const deleteUser = userService.deleteUser;
