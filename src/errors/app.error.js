export class AppError extends Error {
  constructor(message, status = 500, code = "INTERNAL_ERROR", details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message, details) {
  return new AppError(message, 400, "VALIDATION_ERROR", details);
}

export function notFound(resource) {
  return new AppError(`${resource} not found`, 404, "NOT_FOUND");
}
