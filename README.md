# Tasking Backend 🚀

Backend service for Tasking, a workspace-isolated, role-based task management system
with work logging, analytics, caching and authentication.

## Tech Stack
- Node.js, Express.js
- MongoDB, Mongoose
- Redis (Upstash)
- JWT Auth, bcrypt

## Features
- Role-based auth (ADMIN / MANAGER / USER)
- Admin registration creates a private workspace
- Workspace-scoped users, tasks, work logs, analytics and Redis cache keys
- User management
- Task management with estimated & logged hours
- Work logging with comments
- Analytics & dashboard APIs
- Redis caching with auto invalidation

## Run
npm install
npm run dev

## Workspace model

`POST /api/auth/register-admin` creates an `ADMIN` account and its workspace.
Admins can then create `MANAGER` and `USER` accounts only inside that workspace.
Every protected data query uses the signed-in user's workspace, so a supplied ID
cannot be used to access another admin's data.

### Existing installations

For a database created before workspaces were added, back it up and run the
following once. It moves all legacy records into a workspace owned by the
legacy admin.

```bash
npm run migrate:workspace
```

## Env
PORT=8080
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=
REDIS_URL=
COOKIE_SECURE=false # set true when the app is served over HTTPS

Author: Jatin Sharma
