import { UniqueConstraintError, ValidationError } from "sequelize";
import { logger } from "../config/logger.js";

export function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof UniqueConstraintError) {
    logger.warn("Unique constraint error", { method: request.method, path: request.path });
    return response.status(409).json({
      error: {
        code: "CONFLICT",
        message: "A unique value is already in use"
      }
    });
  }

  if (error instanceof ValidationError) {
    logger.warn("Database validation error", { method: request.method, path: request.path });
    return response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request data"
      }
    });
  }

  const invalidJson = error.type === "entity.parse.failed";
  const status = invalidJson ? 400 : (Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500);
  const message = invalidJson ? "Invalid JSON body" : (status === 500 ? "Internal server error" : error.message);

  if (status === 500) {
    logger.error("Unexpected error", {
      error,
      method: request.method,
      path: request.path
    });
  } else {
    logger.warn(error.message, {
      code: error.code,
      method: request.method,
      path: request.path,
      status
    });
  }

  return response.status(status).json({
    error: {
      code: status === 500 ? "INTERNAL_ERROR" : (invalidJson ? "VALIDATION_ERROR" : error.code ?? "REQUEST_ERROR"),
      message,
      ...(error.details === undefined ? {} : { details: error.details })
    }
  });
}

export function notFoundHandler(request, response) {
  return response.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Route ${request.method} ${request.path} was not found`
    }
  });
}
