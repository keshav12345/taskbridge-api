import {
  createProjectInputSchema,
  projectIdentifierSchema,
  projectStatusSchema,
  type CreateProjectInput,
  type ProjectStatus,
} from "../projects/project.dto";
import type { Project } from "../projects/project.types";
import type { ProjectRepositoryPort } from "../repositories/project.repository";

export class ProjectService {
  constructor(private readonly repository: ProjectRepositoryPort) {}

  /** Creates a project inside the authenticated organisation. */
  async create(
    organisationId: string,
    input: CreateProjectInput,
  ): Promise<Project> {
    const validatedOrganisationId =
      projectIdentifierSchema.parse(organisationId);
    const validatedInput = createProjectInputSchema.parse(input);

    return this.repository.create(validatedInput, validatedOrganisationId);
  }

  /** Retrieves a project only from the authenticated organisation. */
  async getById(
    projectId: string,
    organisationId: string,
  ): Promise<Project> {
    const validatedProjectId = projectIdentifierSchema.parse(projectId);
    const validatedOrganisationId =
      projectIdentifierSchema.parse(organisationId);

    return this.repository.getById(
      validatedProjectId,
      validatedOrganisationId,
    );
  }

  /** Updates a project's status without crossing organisation boundaries. */
  async updateStatus(
    projectId: string,
    organisationId: string,
    status: ProjectStatus,
  ): Promise<Project> {
    const validatedProjectId = projectIdentifierSchema.parse(projectId);
    const validatedOrganisationId =
      projectIdentifierSchema.parse(organisationId);
    const validatedStatus = projectStatusSchema.parse(status);

    return this.repository.updateStatus(
      validatedProjectId,
      validatedOrganisationId,
      validatedStatus,
    );
  }

  /** Returns projects for a team within the authenticated organisation. */
  async getByTeam(
    teamId: string,
    organisationId: string,
  ): Promise<Project[]> {
    const validatedTeamId = projectIdentifierSchema.parse(teamId);
    const validatedOrganisationId =
      projectIdentifierSchema.parse(organisationId);

    return this.repository.getByTeam(
      validatedTeamId,
      validatedOrganisationId,
    );
  }

  /** Deletes a project only when it belongs to the authenticated organisation. */
  async delete(projectId: string, organisationId: string): Promise<void> {
    const validatedProjectId = projectIdentifierSchema.parse(projectId);
    const validatedOrganisationId =
      projectIdentifierSchema.parse(organisationId);

    await this.repository.delete(
      validatedProjectId,
      validatedOrganisationId,
    );
  }
}
