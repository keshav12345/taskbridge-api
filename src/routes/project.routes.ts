import { Router } from "express";
import { ProjectController } from "../controllers/project.controller";
import { requireAuthContext } from "../middleware/require-auth-context.middleware";
import { requireJsonBody } from "../middleware/require-json-body.middleware";
import type { ProjectService } from "../services/project.service";

export function createProjectRouter(projectService: ProjectService): Router {
  const router = Router();
  const controller = new ProjectController(projectService);

  router.post(
    "/projects",
    requireAuthContext,
    requireJsonBody,
    controller.create,
  );
  router.get("/projects/:projectId", requireAuthContext, controller.getById);
  router.get(
    "/teams/:teamId/projects",
    requireAuthContext,
    controller.getByTeam,
  );
  router.patch(
    "/projects/:projectId/status",
    requireAuthContext,
    requireJsonBody,
    controller.updateStatus,
  );
  router.delete("/projects/:projectId", requireAuthContext, controller.delete);

  return router;
}
