import type { ProjectStatus } from "./project.dto";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  teamId: string;
  organisationId: string;
  createdAt: Date;
  updatedAt: Date;
}
