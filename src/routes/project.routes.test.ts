import type { Express, RequestHandler } from "express";
import { describe, expect, it, jest } from "@jest/globals";
import { ProjectNotFoundError } from "../errors/project-not-found.error";
import { logger } from "../logging/logger";
import type {
  CreateProjectInput,
  ProjectStatus,
} from "../projects/project.dto";
import type { Project } from "../projects/project.types";
import type { ProjectRepositoryPort } from "../repositories/project.repository";
import { ProjectService } from "../services/project.service";
import { createApp } from "../app";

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

const verifiedAuthMiddleware: RequestHandler = (
  request,
  _response,
  next,
) => {
  request.auth = { organisationId: "org-1", userId: "user-1" };
  next();
};

function createRepository() {
  return {
    create: jest.fn(
      async (
        _input: CreateProjectInput,
        organisationId: string,
      ): Promise<Project> => ({ ...project, organisationId }),
    ),
    getById: jest.fn(
      async (
        _projectId: string,
        organisationId: string,
      ): Promise<Project> => ({ ...project, organisationId }),
    ),
    updateStatus: jest.fn(
      async (
        _projectId: string,
        organisationId: string,
        status: ProjectStatus,
      ): Promise<Project> => ({ ...project, organisationId, status }),
    ),
    getByTeam: jest.fn(
      async (
        _teamId: string,
        organisationId: string,
      ): Promise<Project[]> => [{ ...project, organisationId }],
    ),
    delete: jest.fn(
      async (_projectId: string, _organisationId: string): Promise<void> =>
        undefined,
    ),
  } satisfies ProjectRepositoryPort;
}

async function withServer(
  app: Express,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = app.listen(0, "127.0.0.1");

  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  try {
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Test server did not bind to a TCP port.");
    }

    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
}

function createTestApp(repository: ProjectRepositoryPort, withAuth = true) {
  const authMiddleware = withAuth ? verifiedAuthMiddleware : undefined;
  return createApp(new ProjectService(repository), authMiddleware);
}

describe("Project REST API", () => {
  it("creates a project and uses the authenticated organisation", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Migration work",
          teamId: "team-1",
        }),
      });

      expect(response.status).toBe(201);
      expect(response.headers.get("location")).toBe(
        "/api/projects/project-1",
      );
      expect(await response.json()).toMatchObject({
        id: "project-1",
        organisationId: "org-1",
      });
      expect(repository.create).toHaveBeenCalledWith(
        { name: "Migration work", teamId: "team-1" },
        "org-1",
      );
    });
  });

  it("gets a project by ID within the authenticated organisation", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects/project-1`);

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ id: "project-1" });
      expect(repository.getById).toHaveBeenCalledWith("project-1", "org-1");
    });
  });

  it("lists projects for a team within the authenticated organisation", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/api/teams/team-1/projects`,
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject([
        { id: "project-1", organisationId: "org-1" },
      ]);
      expect(repository.getByTeam).toHaveBeenCalledWith("team-1", "org-1");
    });
  });

  it("updates project status after validating the body", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/api/projects/project-1/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "IN_PROGRESS" }),
        },
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        id: "project-1",
        status: "IN_PROGRESS",
      });
      expect(repository.updateStatus).toHaveBeenCalledWith(
        "project-1",
        "org-1",
        "IN_PROGRESS",
      );
    });
  });

  it("rejects invalid project input and status with 400 responses", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const invalidProject = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Project",
          teamId: "team-1",
          organisationId: "org-2",
        }),
      });
      const invalidStatus = await fetch(
        `${baseUrl}/api/projects/project-1/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "UNKNOWN" }),
        },
      );

      expect(invalidProject.status).toBe(400);
      expect(invalidStatus.status).toBe(400);
      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.updateStatus).not.toHaveBeenCalled();
    });
  });

  it("returns 400 for malformed JSON and invalid path parameters", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const malformedJson = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      });
      const invalidPathParameter = await fetch(
        `${baseUrl}/api/projects/%20`,
      );

      expect(malformedJson.status).toBe(400);
      expect(invalidPathParameter.status).toBe(400);
      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.getById).not.toHaveBeenCalled();
    });
  });

  it("returns 415 when a body endpoint receives a non-JSON content type", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects`, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ name: "Project", teamId: "team-1" }),
      });

      expect(response.status).toBe(415);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  it("returns 401 when verified authentication context is absent", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository, false), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects/project-1`);

      expect(response.status).toBe(401);
      expect(repository.getById).not.toHaveBeenCalled();
    });
  });

  it("returns 404 for a project that is absent from the organisation", async () => {
    const repository = createRepository();
    repository.getById.mockRejectedValueOnce(new ProjectNotFoundError());

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects/project-1`);

      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        error: { code: "PROJECT_NOT_FOUND" },
      });
    });
  });

  it("returns 204 after deleting a project", async () => {
    const repository = createRepository();

    await withServer(createTestApp(repository), async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/projects/project-1`, {
        method: "DELETE",
      });

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(repository.delete).toHaveBeenCalledWith("project-1", "org-1");
    });
  });

  it("does not expose unexpected error details", async () => {
    const repository = createRepository();
    repository.getById.mockRejectedValueOnce(
      new Error("sensitive database detail"),
    );
    logger.silent = true;

    try {
      await withServer(createTestApp(repository), async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/projects/project-1`);
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(JSON.stringify(body)).not.toContain("sensitive database detail");
        expect(response.headers.get("x-request-id")).toBeTruthy();
      });
    } finally {
      logger.silent = false;
    }
  });
});
