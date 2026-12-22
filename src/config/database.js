import { Sequelize } from "sequelize";
import { configuration } from "./config.js";

export const sequelize = new Sequelize(
  configuration.database.name,
  configuration.database.user ?? "",
  configuration.database.password ?? "",
  {
    host: configuration.database.host,
    port: configuration.database.port,
    dialect: "postgres",
    logging: false
  }
);
