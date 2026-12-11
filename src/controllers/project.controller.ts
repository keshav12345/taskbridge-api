import type { Request, RequestHandler } from "express";
import { z } from "zod";
import type { AuthContext } from "../auth/auth-context";
import { AuthenticationRequiredError } from "../errors/authentication-required.error";
import {
  createProjectInputSchema,
  projectIdentifierSchema,
  projectStatusSchema,
} from "../projects/project.dto";
import type { ProjectService } from "../services/project.service";

const updateProjectStatusInputSchema = z.strictObject({
  status: projectStatusSchema,
});

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  /** Creates a project for the authenticated organisation. */
  readonly create: RequestHandler = async (request, response) => {
    const authContext = this.getAuthContext(request);
    const input = createProjectInputSchema.parse(request.body);
    const project = await this.projectService.create(
      authContext.organisationId,
      input,
    );

    response
      .location(`/api/projects/${encodeURIComponent(project.id)}`)
      .status(201)
      .json(project);
  };

  /** Returns a project from the authenticated organisation. */
  readonly getById: RequestHandler = async (request, response) => {
    const authContext = this.getAuthContext(request);
    const project = await this.projectService.getById(
      projectIdentifierSchema.parse(request.params.projectId),
      authContext.organisationId,
    );

    response.status(200).json(project);
  };

  /** Lists a team's projects within the authenticated organisation. */
  readonly getByTeam: RequestHandler = async (request, response) => {
    const authContext = this.getAuthContext(request);
    const projects = await this.projectService.getByTeam(
      projectIdentifierSchema.parse(request.params.teamId),
      authContext.organisationId,
    );

    response.status(200).json(projects);
  };

  /** Updates a project status in the authenticated organisation. */
  readonly updateStatus: RequestHandler = async (request, response) => {
    const authContext = this.getAuthContext(request);
    const { status } = updateProjectStatusInputSchema.parse(request.body);
    const project = await this.projectService.updateStatus(
      projectIdentifierSchema.parse(request.params.projectId),
      authContext.organisationId,
      status,
    );

    response.status(200).json(project);
  };

  /** Deletes a project from the authenticated organisation. */
  readonly delete: RequestHandler = async (request, response) => {
    const authContext = this.getAuthContext(request);

    await this.projectService.delete(
      projectIdentifierSchema.parse(request.params.projectId),
      authContext.organisationId,
    );

    response.status(204).end();
  };

  private getAuthContext(request: Request): AuthContext {
    if (!request.auth) {
      throw new AuthenticationRequiredError();
    }

    return request.auth;
  }
}
