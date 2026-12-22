import { makeController } from "./controller.factory.js";
import * as routeService from "../services/route.service.js";

export const routeController = makeController({
  create: routeService.createRoute,
  get: routeService.getRoute,
  update: routeService.updateRoute,
  remove: routeService.deleteRoute
});

export async function analyzeRoute(request, response, next) {
  try {
    return response.status(200).json(await routeService.analyzeRoute(request.body));
  } catch (error) {
    return next(error);
  }
}
