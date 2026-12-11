import { z } from "zod";

export const createProjectInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  teamId: z.string().trim().min(1),
});

export const projectStatusSchema = z.enum([
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
]);

export const projectIdentifierSchema = z.string().trim().min(1);

export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;
export type ProjectStatus = z.infer<typeof projectStatusSchema>;
