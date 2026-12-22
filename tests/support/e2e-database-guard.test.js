import { describe, expect, test } from "@jest/globals";
import { assertE2eDatabaseSafety } from "./e2e-database-guard.js";

const safe = {
  consent: "1",
  nodeEnv: "test",
  host: "127.0.0.1",
  port: 55432,
  database: "path_finder_e2e",
  user: "path_finder_e2e",
  password: "unique-test-value"
};

describe("destructive E2E database guard", function () {
  test("accepts only the dedicated local configuration and connected identity", function () {
    expect(() => assertE2eDatabaseSafety(safe)).not.toThrow();
    expect(() => assertE2eDatabaseSafety({
      ...safe, actualDatabase: safe.database, actualUser: safe.user
    })).not.toThrow();
  });

  test.each([
    { consent: undefined },
    { nodeEnv: "development" },
    { host: "localhost" },
    { host: "192.0.2.1" },
    { port: 5432 },
    { database: "path_finder" },
    { user: "postgres" },
    { password: "" },
    { password: "replace_with_a_password" },
    { actualDatabase: "path_finder", actualUser: safe.user },
    { actualDatabase: safe.database, actualUser: "postgres" }
  ])("rejects unsafe overrides before destructive operations: %j", function (override) {
    expect(() => assertE2eDatabaseSafety({ ...safe, ...override })).toThrow("E2E reset refused");
  });
});
