import { afterEach, describe, expect, test } from "@jest/globals";
import { validateRuntimeConfiguration } from "../../src/config/config.js";

const originalUser = process.env.DB_USER;
const originalPassword = process.env.DB_PASSWORD;

afterEach(function () {
  if (originalUser === undefined) delete process.env.DB_USER;
  else process.env.DB_USER = originalUser;
  if (originalPassword === undefined) delete process.env.DB_PASSWORD;
  else process.env.DB_PASSWORD = originalPassword;
});

describe("runtime configuration", function () {
  test.each(["DB_USER", "DB_PASSWORD"])("fails clearly when %s is missing", function (key) {
    process.env.DB_USER = "local-user";
    process.env.DB_PASSWORD = "local-password";
    delete process.env[key];
    expect(() => validateRuntimeConfiguration()).toThrow(key);
  });
});
