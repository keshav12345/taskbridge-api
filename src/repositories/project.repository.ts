import {
  Prisma,
  type PrismaClient,
  type ProjectStatus,
} from "../../generated/prisma/client";
import type { CreateProjectInput } from "../projects/project.dto";
import type { Project } from "../projects/project.types";
import { ProjectNotFoundError } from "../errors/project-not-found.error";

export interface ProjectRepositoryPort {
  create(input: CreateProjectInput, organisationId: string): Promise<Project>;
  getById(projectId: string, organisationId: string): Promise<Project>;
  updateStatus(
    projectId: string,
    organisationId: string,
    status: ProjectStatus,
  ): Promise<Project>;
  getByTeam(teamId: string, organisationId: string): Promise<Project[]>;
  delete(projectId: string, organisationId: string): Promise<void>;
}

export class ProjectRepository implements ProjectRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    input: CreateProjectInput,
    organisationId: string,
  ): Promise<Project> {
    return this.prisma.project.create({
      data: {
        ...input,
        description: input.description ?? null,
        organisationId,
      },
    });
  }

  async getById(
    projectId: string,
    organisationId: string,
  ): Promise<Project> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organisationId },
    });

    if (!project) {
      throw new ProjectNotFoundError();
    }

    return project;
  }

  async updateStatus(
    projectId: string,
    organisationId: string,
    status: ProjectStatus,
  ): Promise<Project> {
    try {
      return await this.prisma.project.update({
        where: { id: projectId, organisationId },
        data: { status },
      });
    } catch (error) {
      this.throwIfNotFound(error);
      throw error;
    }
  }

  async getByTeam(
    teamId: string,
    organisationId: string,
  ): Promise<Project[]> {
    return this.prisma.project.findMany({
      where: { teamId, organisationId },
      orderBy: { createdAt: "desc" },
    });
  }

  async delete(projectId: string, organisationId: string): Promise<void> {
    try {
      await this.prisma.project.delete({
        where: { id: projectId, organisationId },
      });
    } catch (error) {
      this.throwIfNotFound(error);
      throw error;
    }
  }

  private throwIfNotFound(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new ProjectNotFoundError();
    }
  }
}
