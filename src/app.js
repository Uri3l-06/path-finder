import express from "express";
import { routes } from "./routes/index.routes.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { requestLogger } from "./middlewares/request.logger.js";

export const app = express();
app.use(express.json());
app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.use(requestLogger);
app.use("/api", routes);
app.use(notFoundHandler);
app.use(errorHandler);
