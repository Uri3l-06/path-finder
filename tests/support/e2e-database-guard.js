const E2E_DATABASE = "path_finder_e2e";
const E2E_USER = "path_finder_e2e";
const E2E_HOST = "127.0.0.1";
const E2E_PORT = 55432;

export function assertE2eDatabaseSafety({ consent, nodeEnv, host, port, database, user, password, actualDatabase, actualUser }) {
  if (consent !== "1" || nodeEnv !== "test") {
    throw new Error("E2E reset refused: PATH_FINDER_E2E_ALLOW_DESTRUCTIVE=1 and NODE_ENV=test are required");
  }
  if (host !== E2E_HOST || Number(port) !== E2E_PORT || database !== E2E_DATABASE || user !== E2E_USER) {
    throw new Error("E2E reset refused: use the dedicated local database, user and port from compose.e2e.yaml");
  }
  if (typeof password !== "string" || password.trim() === "" || password.startsWith("replace_with_")) {
    throw new Error("E2E reset refused: set a distinct E2E database password");
  }
  if (actualDatabase !== undefined && (actualDatabase !== E2E_DATABASE || actualUser !== E2E_USER)) {
    throw new Error("E2E reset refused: connected database identity does not match the dedicated E2E database");
  }
}
