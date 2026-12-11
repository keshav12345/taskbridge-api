import type { RequestHandler } from "express";
import { authContextSchema } from "../auth/auth-context";
import { AuthenticationRequiredError } from "../errors/authentication-required.error";

export const requireAuthContext: RequestHandler = (
  request,
  _response,
  next,
) => {
  const parsedContext = authContextSchema.safeParse(request.auth);

  if (!parsedContext.success) {
    next(new AuthenticationRequiredError());
    return;
  }

  request.auth = parsedContext.data;
  next();
};
