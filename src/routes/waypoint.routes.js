import { Router } from "express";
import { waypointController } from "../controllers/waypoint.controller.js";
import { withTracking } from "../middlewares/tracking.middleware.js";

export const waypointRoutes = Router();
waypointRoutes.post("/", withTracking(waypointController.create));
waypointRoutes.get("/:waypointId", withTracking(waypointController.get));
waypointRoutes.put("/:waypointId", withTracking(waypointController.update));
waypointRoutes.delete("/:waypointId", withTracking(waypointController.remove));
