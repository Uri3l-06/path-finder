import { logger } from "../config/logger.js";
import { recordRequest } from "../services/tracking.service.js";

function getEndpoint(request) {
  const endpoint = `${request.baseUrl}${request.route.path}`;
  return endpoint.length > 1 ? endpoint.replace(/\/$/, "") : endpoint;
}

export function withTracking(controller) {
  return function trackedController(request, response, next) {
    const startedAt = performance.now();

    response.once("finish", function () {
      recordRequest({
        endpointAccess: getEndpoint(request),
        requestMethod: request.method,
        statusCode: response.statusCode,
        durationMs: performance.now() - startedAt,
        userId: null
      }).catch((error) => logger.error("Could not save API tracking", { error }));
    });

    return controller(request, response, next);
  };
}
