import { z } from "zod";

export interface AuthContext {
  organisationId: string;
  userId: string;
}

export const authContextSchema = z.object({
  organisationId: z.string().trim().min(1),
  userId: z.string().trim().min(1),
});
