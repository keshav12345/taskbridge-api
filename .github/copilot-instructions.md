# TaskBridge Copilot Instructions

## Technology Stack
Use Node.js, TypeScript, Express.js, Prisma ORM, SQLite, Zod,
Winston and Jest.

## Architecture
Follow layered architecture:

Controller -> Service -> Repository -> Prisma Model

- Controllers handle HTTP requests and responses.
- Services contain business logic only.
- Repositories contain all database operations.
- Services must not directly import Prisma.

## TypeScript Standards
- Use strict TypeScript.
- Do not use `any`.
- Define explicit input and output types.
- Use camelCase for variables and functions.
- Use PascalCase for classes, interfaces and types.
- Document public methods.

## Multi-tenant Security
- Every Project, AuditLog and Notification must contain organisationId.
- Get organisationId and userId from authenticated request context.
- Never trust organisationId or userId from the request body.
- Every read, update and delete operation must filter by organisationId.
- Never expose records belonging to another organisation.
- Apply authorization before making changes.

## Validation and Error Handling
- Validate requests with Zod.
- Use specific application errors.
- Do not expose stack traces or database errors to clients.

## Logging
- Use structured Winston logging.
- Include requestId, operation, userId and organisationId.
- Never log passwords, tokens, full request bodies or actor IP addresses.
- Do not use console.log in production code.

## Database
- Use Prisma ORM.
- Keep database operations inside repositories.
- Avoid raw SQL.
- Audit entries must be append-only and immutable.
- Use transactions when project changes, audit entries and notifications
  must succeed or fail together.

## Testing
- Use Jest.
- Test successful and unsuccessful scenarios.
- Test authorization and organisation-level isolation.
- Verify that audit entries cannot be updated or deleted.

## Copilot Usage
- Review every generated suggestion before accepting it.
- Do not assume AI-generated code is secure or correct.
- Record important prompts and manual corrections in PROMPTS.md.