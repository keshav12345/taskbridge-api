# TaskBridge API

TaskBridge is a multi-tenant B2B SaaS application containing:

1. Project Service
2. Notification and Audit Service

## Technology Stack

- Node.js
- TypeScript
- Express.js
- Prisma ORM
- SQLite
- Zod
- Winston
- Jest

## Architecture

The application follows layered architecture:

Controller -> Service -> Repository -> Prisma Model

- Controllers handle HTTP requests and responses.
- Services contain business logic.
- Repositories contain database operations.
- Prisma manages database access.

## Security

Every Project, AuditLog and Notification belongs to an organisation.

All read, update and delete operations must enforce organisation-level
tenant isolation. User and organisation details must come from the
authenticated request context.

## Projects

Projects are stored in SQLite through Prisma. Each project has a team ID and
an organisation ID; repository queries scope reads and mutations to the
authenticated organisation. The `ProjectService` provides create, status
update, team lookup and delete operations.

After changing the Prisma schema, create/apply a local migration and refresh
the generated client:

```bash
npm run prisma:migrate -- --name add_projects
npm run prisma:generate
```

## Project API

The API is mounted under `/api`:

| Method | Path | Success |
| --- | --- | --- |
| `POST` | `/api/projects` | `201 Created` |
| `GET` | `/api/projects/:projectId` | `200 OK` |
| `GET` | `/api/teams/:teamId/projects` | `200 OK` |
| `PATCH` | `/api/projects/:projectId/status` | `200 OK` |
| `DELETE` | `/api/projects/:projectId` | `204 No Content` |

Supply a verified authentication middleware to `createApp`. It must set
`request.auth` with `organisationId` and `userId` before project routes run.
Project routes reject missing or malformed context with `401`; they never read
tenant identity from request headers or bodies.
The standalone server has no authentication provider configured, so protected
project requests remain closed with `401` until a verified middleware is
provided.

Errors use a JSON `error` object containing a stable code, message and request
ID. Validation errors use `400`, missing or out-of-organisation projects use
`404`, and unexpected errors return a generic `500` message.

## Setup

Install dependencies:

```bash
npm install