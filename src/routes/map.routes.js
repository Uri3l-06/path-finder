import { Router } from "express";
import { mapController } from "../controllers/map.controller.js";
import { getObstaclesByMap } from "../controllers/obstacle.controller.js";
import { getWaypointsByMap } from "../controllers/waypoint.controller.js";
import { withTracking } from "../middlewares/tracking.middleware.js";

export const mapRoutes = Router();
mapRoutes.post("/", withTracking(mapController.create));
mapRoutes.get("/:mapId/obstacles", withTracking(getObstaclesByMap));
mapRoutes.get("/:mapId/waypoints", withTracking(getWaypointsByMap));
mapRoutes.get("/:id", withTracking(mapController.get));
mapRoutes.put("/:id", withTracking(mapController.update));
mapRoutes.delete("/:id", withTracking(mapController.remove));
