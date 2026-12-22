import { Router } from "express";
import { mapRoutes } from "./map.routes.js";
import { obstacleRoutes } from "./obstacle.routes.js";
import { routeRoutes } from "./route.routes.js";
import { userRoutes } from "./user.routes.js";
import { waypointRoutes } from "./waypoint.routes.js";
import { statsRoutes } from "./stats.routes.js";

export const routes = Router();

routes.use("/maps", mapRoutes);
routes.use("/obstacles", obstacleRoutes);
routes.use("/waypoints", waypointRoutes);
routes.use("/routes", routeRoutes);
routes.use("/users", userRoutes);
routes.use("/stats", statsRoutes);
