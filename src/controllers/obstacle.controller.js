import { makeController } from "./controller.factory.js";
import * as obstacleService from "../services/obstacle.service.js";

export const obstacleController = makeController({
  create: obstacleService.createObstacle,
  get: obstacleService.getObstacle,
  update: obstacleService.updateObstacle,
  remove: obstacleService.deleteObstacle
}, "obstacleId");

export async function getObstaclesByMap(request, response, next) {
  try {
    return response.status(200).json(
      await obstacleService.getObstaclesByMap(request.params.mapId)
    );
  } catch (error) {
    return next(error);
  }
}
