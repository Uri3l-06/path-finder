import { makeController } from "./controller.factory.js";
import * as mapService from "../services/map.service.js";

export const mapController = makeController({
  create: mapService.createMap,
  get: mapService.getMap,
  update: mapService.updateMap,
  remove: mapService.deleteMap
});
