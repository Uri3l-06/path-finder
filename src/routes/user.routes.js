import { Router } from "express";
import { userController } from "../controllers/user.controller.js";
import { withTracking } from "../middlewares/tracking.middleware.js";

export const userRoutes = Router();
userRoutes.post("/", withTracking(userController.create));
userRoutes.get("/:id", withTracking(userController.get));
userRoutes.put("/:id", withTracking(userController.update));
userRoutes.delete("/:id", withTracking(userController.remove));
