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

## Setup

Install dependencies:

```bash
npm install