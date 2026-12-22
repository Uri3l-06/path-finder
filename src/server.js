import { app } from "./app.js";
import { configuration, validateRuntimeConfiguration } from "./config/config.js";
import { sequelize } from "./models/index.js";
import { logger } from "./config/logger.js";

function reportServerStarted() {
  logger.info(`Server running at http://${configuration.apiBindHost}:${configuration.port}`);
}

try {
  validateRuntimeConfiguration();
  await sequelize.authenticate();
  await sequelize.sync();
  app.listen(configuration.port, configuration.apiBindHost, reportServerStarted);
} catch (error) {
  logger.error("Could not start the server", { message: error.message });
  process.exit(1);
}
