import { makeController } from "./controller.factory.js";
import * as waypointService from "../services/waypoint.service.js";

export const waypointController = makeController({
  create: waypointService.createWaypoint,
  get: waypointService.getWaypoint,
  update: waypointService.updateWaypoint,
  remove: waypointService.deleteWaypoint
}, "waypointId");

export async function getWaypointsByMap(request, response, next) {
  try {
    return response.status(200).json(
      await waypointService.getWaypointsByMap(request.params.mapId)
    );
  } catch (error) {
    return next(error);
  }
}
