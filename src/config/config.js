import "dotenv/config";

export const configuration = {
  port: Number(process.env.PORT || 3000),
  apiBindHost: process.env.API_BIND_HOST || "127.0.0.1",
  map: {
    maxWidth: Number(process.env.MAX_MAP_WIDTH || 200),
    maxHeight: Number(process.env.MAX_MAP_HEIGHT || 200),
    maxPathLength: Number(process.env.MAX_PATH_LENGTH || 10000),
    maxVisitedPositions: Number(process.env.MAX_VISITED_POSITIONS || 40000),
    maxWaypoints: Number(process.env.MAX_WAYPOINTS || 20)
  },
  database: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    name: process.env.DB_NAME || "path_finder",
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  }
};

export function validateRuntimeConfiguration() {
  for (const key of ["DB_USER", "DB_PASSWORD"]) {
    if (typeof process.env[key] !== "string" || process.env[key].trim() === "") {
      throw new Error(`Missing required environment variable: ${key}. Copy .env.example to .env and set a local value.`);
    }
  }
  if (Number.isSafeInteger(configuration.map.maxWaypoints) === false || configuration.map.maxWaypoints < 1 || configuration.map.maxWaypoints > 32) {
    throw new Error("MAX_WAYPOINTS must be an integer between 1 and 32");
  }
}
