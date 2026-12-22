import { Router } from "express";
import {
  getPopularEndpoint,
  getRequestStats,
  getResponseTimeStats,
  getStatusCodeStats
} from "../controllers/stats.controller.js";

export const statsRoutes = Router();
statsRoutes.get("/requests", getRequestStats);
statsRoutes.get("/response-times", getResponseTimeStats);
statsRoutes.get("/status-codes", getStatusCodeStats);
statsRoutes.get("/popular-endpoints", getPopularEndpoint);
