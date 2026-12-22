import { describe, expect, jest, test } from "@jest/globals";
import { ValidationError } from "sequelize";
import { errorHandler } from "../../src/middlewares/error.middleware.js";

function handle(error) {
  const response = {
    headersSent: false,
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  errorHandler(error, {
    method: "POST", path: "/api/maps", originalUrl: "/api/maps?token=fake-sensitive-value"
  }, response, jest.fn());
  return response;
}

describe("error middleware", function () {
  test("uses a stable 400 for malformed JSON", function () {
    const result = handle(Object.assign(new SyntaxError("body detail"), {
      type: "entity.parse.failed", status: 400
    }));
    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual({ error: {
      code: "VALIDATION_ERROR", message: "Invalid JSON body"
    } });
  });

  test("does not expose Sequelize validation internals", function () {
    const result = handle(new ValidationError("database detail"));
    expect(result.statusCode).toBe(400);
    expect(result.body.error).toEqual({
      code: "VALIDATION_ERROR", message: "Invalid request data"
    });
  });

  test("keeps unexpected errors generic", function () {
    const result = handle(new Error("internal detail"));
    expect(result.statusCode).toBe(500);
    expect(result.body.error).toEqual({
      code: "INTERNAL_ERROR", message: "Internal server error"
    });
  });
});
