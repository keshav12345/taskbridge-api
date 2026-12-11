import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AuthenticationRequiredError } from "../errors/authentication-required.error";
import { ProjectNotFoundError } from "../errors/project-not-found.error";
import { UnsupportedMediaTypeError } from "../errors/unsupported-media-type.error";
import { logger } from "../logging/logger";

interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
    issues?: Array<{ path: string; message: string }>;
  };
}

function sendError(
  response: Parameters<ErrorRequestHandler>[2],
  requestId: string,
  status: number,
  code: string,
  message: string,
  issues?: Array<{ path: string; message: string }>,
): void {
  const error: ApiErrorResponse["error"] = {
    code,
    message,
    requestId,
    ...(issues ? { issues } : {}),
  };

  response.status(status).json({ error } satisfies ApiErrorResponse);
}

function getBodyParserErrorType(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }

  return typeof error.type === "string" ? error.type : undefined;
}

export const notFoundHandler: RequestHandler = (request, response) => {
  sendError(
    response,
    request.requestId ?? "unknown",
    404,
    "ROUTE_NOT_FOUND",
    "Route not found.",
  );
};

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const requestId = request.requestId ?? "unknown";

  if (error instanceof ZodError) {
    sendError(
      response,
      requestId,
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      error.issues.map((issue) => ({
        path: issue.path.map(String).join("."),
        message: issue.message,
      })),
    );
    return;
  }

  if (error instanceof AuthenticationRequiredError) {
    sendError(
      response,
      requestId,
      401,
      "UNAUTHENTICATED",
      "Authentication is required.",
    );
    return;
  }

  if (error instanceof ProjectNotFoundError) {
    sendError(
      response,
      requestId,
      404,
      "PROJECT_NOT_FOUND",
      "Project not found.",
    );
    return;
  }

  if (error instanceof UnsupportedMediaTypeError) {
    sendError(
      response,
      requestId,
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "A JSON request body is required.",
    );
    return;
  }

  const bodyParserErrorType = getBodyParserErrorType(error);
  if (bodyParserErrorType === "entity.parse.failed") {
    sendError(
      response,
      requestId,
      400,
      "INVALID_JSON",
      "Request body must contain valid JSON.",
    );
    return;
  }

  if (bodyParserErrorType === "entity.too.large") {
    sendError(
      response,
      requestId,
      413,
      "PAYLOAD_TOO_LARGE",
      "Request body is too large.",
    );
    return;
  }

  if (
    bodyParserErrorType === "encoding.unsupported" ||
    bodyParserErrorType === "charset.unsupported"
  ) {
    sendError(
      response,
      requestId,
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Request encoding is not supported.",
    );
    return;
  }

  if (error instanceof URIError) {
    sendError(
      response,
      requestId,
      400,
      "INVALID_PATH_PARAMETER",
      "Path parameter is invalid.",
    );
    return;
  }

  logger.error("Unhandled API request error", {
    requestId,
    operation: `${request.method} ${request.path}`,
    userId: request.auth?.userId ?? "anonymous",
    organisationId: request.auth?.organisationId ?? "unavailable",
    errorName: error instanceof Error ? error.name : "UnknownError",
  });

  sendError(
    response,
    requestId,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred.",
  );
};
