import type { RequestHandler } from "express";
import { UnsupportedMediaTypeError } from "../errors/unsupported-media-type.error";

export const requireJsonBody: RequestHandler = (
  request,
  _response,
  next,
) => {
  if (!request.is("application/json")) {
    next(new UnsupportedMediaTypeError());
    return;
  }

  next();
};
