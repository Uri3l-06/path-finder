import * as trackingService from "../services/tracking.service.js";

function createStatsController(getStats) {
  return async function statsController(request, response, next) {
    try {
      return response.status(200).json(await getStats());
    } catch (error) {
      return next(error);
    }
  };
}

export const getRequestStats = createStatsController(trackingService.getRequestStats);
export const getResponseTimeStats = createStatsController(trackingService.getResponseTimeStats);
export const getStatusCodeStats = createStatsController(trackingService.getStatusCodeStats);
export const getPopularEndpoint = createStatsController(trackingService.getPopularEndpoint);
