import { logger } from "../config/logger.js";

export function requestLogger(request, response, next) {
  const startedAt = performance.now();

  response.on("finish", function () {
    logger.info("HTTP request", {
      method: request.method,
      path: request.originalUrl,
      status: response.statusCode,
      durationMs: Number((performance.now() - startedAt).toFixed(3))
    });
  });

  next();
}
