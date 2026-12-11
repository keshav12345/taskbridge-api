import { describe, expect, it, jest } from "@jest/globals";
import type { ProjectStatus } from "../projects/project.dto";
import type { Project } from "../projects/project.types";
import type { ProjectRepositoryPort } from "../repositories/project.repository";
import { ProjectService } from "./project.service";

const project = {
  id: "project-1",
  name: "Migration work",
  description: null,
  status: "PLANNED",
  teamId: "team-1",
  organisationId: "org-1",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
} satisfies Project;

function createRepository(): ProjectRepositoryPort {
  return {
    create: jest.fn(async () => project),
    getById: jest.fn(async () => project),
    updateStatus: jest.fn(async () => project),
    getByTeam: jest.fn(async () => [project]),
    delete: jest.fn(async () => undefined),
  };
}

describe("ProjectService", () => {
  it("creates a project with the authenticated organisation", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);

    await service.create("org-1", {
      name: " Migration work ",
      teamId: "team-1",
    });

    expect(repository.create).toHaveBeenCalledWith(
      { name: "Migration work", teamId: "team-1" },
      "org-1",
    );
  });

  it("scopes project lookup by organisation", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);

    await expect(service.getById("project-1", "org-1")).resolves.toEqual(
      project,
    );

    expect(repository.getById).toHaveBeenCalledWith("project-1", "org-1");
  });

  it("scopes status updates by organisation", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);

    await service.updateStatus(
      "project-1",
      "org-1",
      "IN_PROGRESS",
    );

    expect(repository.updateStatus).toHaveBeenCalledWith(
      "project-1",
      "org-1",
      "IN_PROGRESS",
    );
  });

  it("scopes team lookups and deletes by organisation", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);

    await expect(service.getByTeam("team-1", "org-1")).resolves.toEqual([
      project,
    ]);
    await service.delete("project-1", "org-1");

    expect(repository.getByTeam).toHaveBeenCalledWith("team-1", "org-1");
    expect(repository.delete).toHaveBeenCalledWith("project-1", "org-1");
  });

  it("rejects project input containing an organisation id", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);
    const input = Object.assign(
      { name: "Project", teamId: "team-1" },
      { organisationId: "org-2" },
    );

    await expect(service.create("org-1", input)).rejects.toThrow();

    expect(repository.create).not.toHaveBeenCalled();
  });

  it("rejects blank identifiers before calling the repository", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);

    await expect(service.getByTeam("team-1", "  ")).rejects.toThrow();
    await expect(service.delete("  ", "org-1")).rejects.toThrow();

    expect(repository.getByTeam).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it("rejects an unsupported status at runtime", async () => {
    const repository = createRepository();
    const service = new ProjectService(repository);
    const invalidStatus = "UNKNOWN" as ProjectStatus;

    await expect(
      service.updateStatus("project-1", "org-1", invalidStatus),
    ).rejects.toThrow();

    expect(repository.updateStatus).not.toHaveBeenCalled();
  });
});
