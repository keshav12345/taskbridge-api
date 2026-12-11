import express, { type Express, type RequestHandler } from "express";
import type { ProjectService } from "./services/project.service";
import { createProjectRouter } from "./routes/project.routes";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error-handler.middleware";
import { requestIdMiddleware } from "./middleware/request-id.middleware";

export function createApp(
  projectService: ProjectService,
  verifiedAuthMiddleware?: RequestHandler,
): Express {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(express.json({ limit: "1mb" }));

  if (verifiedAuthMiddleware) {
    app.use("/api", verifiedAuthMiddleware);
  }

  app.get("/health", (_request, response) => {
    response.status(200).json({
      status: "ok",
      service: "taskbridge-api",
    });
  });

  app.use("/api", createProjectRouter(projectService));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
