# GitHub Copilot prompts

## Implementation

- "Generate a Project model and a Project service with create, update status, get by team, and delete functions. Use a database."
- "Create REST API routes/controllers for the Project service using the existing project structure. Add endpoints to create a project, get a project by ID, list projects by team, update project status, and delete a project. Ensure organisation isolation, input validation, proper HTTP status codes, and consistent error handling. Add Jest tests for all endpoints. Run TypeScript checks and all tests. Do not modify unrelated files."

## Review and testing

- "Review the newly implemented Project model, repository, service, migration, and Jest tests against the project requirements. Identify bugs, security issues, missing validations, and edge cases. Apply only necessary improvements, then run TypeScript checks and all tests. Do not modify unrelated files."

## Documentation

- "Review the completed TaskBridge Project feature and update README.md with setup instructions, environment configuration, Prisma migration commands, how to run the application, how to run tests, and documentation for all Project REST API endpoints. Include example request and response payloads, authentication-context assumptions, organisation-isolation behavior, and HTTP status codes. Also update PROMPTS.md with the important GitHub Copilot prompts used during implementation, review, testing, and documentation. Do not change application code. Run relevant checks after updating the documentation."

## Implementation note

Project routes require an upstream verified middleware to set
`request.auth`; tenant identity is never read from request bodies or headers.
The standalone server has no authentication provider configured and fails
closed with `401` on protected Project routes until one is integrated.
