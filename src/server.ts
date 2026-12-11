import { createApp } from "./app";
import { prisma } from "./database/prisma";
import { logger } from "./logging/logger";
import { ProjectRepository } from "./repositories/project.repository";
import { ProjectService } from "./services/project.service";

const port = process.env.PORT ?? 3000;

const projectService = new ProjectService(new ProjectRepository(prisma));
const app = createApp(projectService);

app.listen(port, () => {
  logger.info("TaskBridge API is listening", { port });
});