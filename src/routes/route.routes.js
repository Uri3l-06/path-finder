import { Router } from "express";
import { analyzeRoute, routeController } from "../controllers/route.controller.js";
import { withTracking } from "../middlewares/tracking.middleware.js";

export const routeRoutes = Router();
routeRoutes.post("/", withTracking(routeController.create));
routeRoutes.post("/analyze", withTracking(analyzeRoute));
routeRoutes.get("/:id", withTracking(routeController.get));
routeRoutes.put("/:id", withTracking(routeController.update));
routeRoutes.delete("/:id", withTracking(routeController.remove));
