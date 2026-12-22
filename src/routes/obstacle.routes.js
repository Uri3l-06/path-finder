import { Router } from "express";
import { obstacleController } from "../controllers/obstacle.controller.js";
import { withTracking } from "../middlewares/tracking.middleware.js";

export const obstacleRoutes = Router();
obstacleRoutes.post("/", withTracking(obstacleController.create));
obstacleRoutes.get("/:obstacleId", withTracking(obstacleController.get));
obstacleRoutes.put("/:obstacleId", withTracking(obstacleController.update));
obstacleRoutes.delete("/:obstacleId", withTracking(obstacleController.remove));
