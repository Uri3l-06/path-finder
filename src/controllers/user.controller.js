import { makeController } from "./controller.factory.js";
import * as userService from "../services/user.service.js";

export const userController = makeController({
  create: userService.createUser,
  get: userService.getUser,
  update: userService.updateUser,
  remove: userService.deleteUser
});
