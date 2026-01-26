# Tasking Backend 🚀

Backend service for Tasking, a role-based task management system with work logging,
analytics, caching and authentication.

## Tech Stack
- Node.js, Express.js
- MongoDB, Mongoose
- Redis (Upstash)
- JWT Auth, bcrypt

## Features
- Role-based auth (ADMIN / MANAGER / USER)
- User management
- Task management with estimated & logged hours
- Work logging with comments
- Analytics & dashboard APIs
- Redis caching with auto invalidation

## Run
npm install
npm run dev

## Env
PORT=8080
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=
REDIS_URL=

Author: Jatin Sharma
