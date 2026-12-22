import { createLogger, format, transports } from "winston";

const loggerTransports = [];

if (process.env.NODE_ENV !== "test") {
  loggerTransports.push(new transports.Console({ format: format.simple() }));
  if (process.env.LOG_TO_FILE !== "false") {
    loggerTransports.push(
      new transports.File({ filename: "logs/error.log", level: "error" }),
      new transports.File({ filename: "logs/app.log" })
    );
  }
}

export const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
  transports: loggerTransports
});
