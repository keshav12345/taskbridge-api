# TaskBridge API

TaskBridge is a multi-tenant API built with Node.js, TypeScript, Express,
Prisma ORM 7, SQLite, Zod, Winston, and Jest.

## Architecture

The application follows:

```text
Controller -> Service -> Repository -> Prisma Model
```

- Controllers validate HTTP inputs and format responses.
- Services contain business logic.
- Repositories contain database operations.
- Prisma accesses the SQLite database.

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root. Keep it out of source control:

```dotenv
DATABASE_URL="file:./dev.db"
PORT=3000
LOG_LEVEL=info
```

`DATABASE_URL` is required. `PORT` and `LOG_LEVEL` are optional; they default
to `3000` and `info`. The SQLite file is created when the first development
migration is applied.

## Prisma migrations

For local development, create and apply a migration, then refresh the generated
client:

```bash
npm run prisma:migrate -- --name add_projects
npm run prisma:generate
```

The migration script uses `prisma7.config.ts` and `DATABASE_URL`. To apply
already-created migrations in a deployment environment, use:

```bash
npm exec -- prisma migrate deploy --config prisma7.config.ts
```

Do not use `migrate dev` against production databases.

## Run the application

Start the development server:

```bash
npm run dev
```

The health endpoint is `GET /health`. To compile the project:

```bash
npm run build
```

### Authentication integration

Project endpoints require a **verified** authentication middleware to populate
`request.auth` with the authenticated `organisationId` and `userId` before
project routes run. The app factory accepts that middleware:

```typescript
const app = createApp(projectService, verifiedAuthMiddleware);
```

The middleware must set this context from verified credentials, not from
request body or tenant headers. The standalone `src/server.ts` currently has
no authentication provider configured, so its Project endpoints return `401`
until a verified middleware is integrated. There is intentionally no
unauthenticated or client-supplied tenant fallback.

## Project REST API

All Project endpoints are mounted under `/api`. Requests that contain a body
must use `Content-Type: application/json`.

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Create a project | `201 Created` |
| `GET` | `/api/projects/:projectId` | Get a project by ID | `200 OK` |
| `GET` | `/api/teams/:teamId/projects` | List a team's projects | `200 OK` |
| `PATCH` | `/api/projects/:projectId/status` | Update project status | `200 OK` |
| `DELETE` | `/api/projects/:projectId` | Delete a project | `204 No Content` |

### Organisation isolation

The `organisationId` for every operation comes from `request.auth`. It is not
accepted from request bodies, query parameters, or headers. Create requests
with extra fields (including `organisationId`) are rejected. Project lookups,
updates, and deletes include the authenticated organisation in their database
filters. A missing project and a project belonging to another organisation
both return the same `404` response so the API does not reveal cross-tenant
records.

### Create a project

`POST /api/projects`

The request accepts `name` (1-120 characters after trimming), optional
`description` (up to 2000 characters), and a non-empty `teamId`. New projects
start with status `PLANNED`.

Request:

```json
{
  "name": "Q3 migration",
  "description": "Move the reporting service",
  "teamId": "team-123"
}
```

Response (`201 Created`; the `Location` header contains the project URL):

```json
{
  "id": "cmexampleprojectid",
  "name": "Q3 migration",
  "description": "Move the reporting service",
  "status": "PLANNED",
  "teamId": "team-123",
  "organisationId": "org-from-auth-context",
  "createdAt": "2026-12-11T12:00:00.000Z",
  "updatedAt": "2026-12-11T12:00:00.000Z"
}
```

`organisationId` in the response is populated from the authenticated context;
do not include it in the request.

### Get a project by ID

`GET /api/projects/:projectId`

Request:

```http
GET /api/projects/cmexampleprojectid
```

Response (`200 OK`) is the Project object shown in the create example. A
missing or out-of-organisation project returns `404`.

### List projects by team

`GET /api/teams/:teamId/projects`

Request:

```http
GET /api/teams/team-123/projects
```

Response (`200 OK`) is an array of Project objects. The list is scoped to the
authenticated organisation and sorted newest first. An empty team result is
`200 OK` with an empty array:

```json
[
  {
    "id": "cmexampleprojectid",
    "name": "Q3 migration",
    "description": "Move the reporting service",
    "status": "PLANNED",
    "teamId": "team-123",
    "organisationId": "org-from-auth-context",
    "createdAt": "2026-12-11T12:00:00.000Z",
    "updatedAt": "2026-12-11T12:00:00.000Z"
  }
]
```

### Update project status

`PATCH /api/projects/:projectId/status`

Allowed statuses are `PLANNED`, `IN_PROGRESS`, and `COMPLETED`. The body only
accepts the `status` property.

Request:

```json
{
  "status": "IN_PROGRESS"
}
```

Response (`200 OK`):

```json
{
  "id": "cmexampleprojectid",
  "name": "Q3 migration",
  "description": "Move the reporting service",
  "status": "IN_PROGRESS",
  "teamId": "team-123",
  "organisationId": "org-from-auth-context",
  "createdAt": "2026-12-11T12:00:00.000Z",
  "updatedAt": "2026-12-11T12:30:00.000Z"
}
```

### Delete a project

`DELETE /api/projects/:projectId`

Request:

```http
DELETE /api/projects/cmexampleprojectid
```

Response: `204 No Content` with an empty body. A missing or
out-of-organisation project returns `404`.

### Error responses

Errors use a JSON `error` object with a stable code, message, and request ID.
Validation errors also include issue paths and messages; submitted values are
not returned.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "requestId": "request-id",
    "issues": [
      {
        "path": "name",
        "message": "Too small: expected string to have >=1 characters"
      }
    ]
  }
}
```

| Status | Meaning |
| --- | --- |
| `400 Bad Request` | Invalid JSON, path parameter, or request fields |
| `401 Unauthorized` | Missing or invalid authentication context |
| `404 Not Found` | Unknown route or project not found in the organisation |
| `413 Payload Too Large` | JSON request body exceeds 1 MB |
| `415 Unsupported Media Type` | Body endpoint received a non-JSON request |
| `500 Internal Server Error` | Unexpected failure; details are not exposed |

## Tests

Run all Jest tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```
