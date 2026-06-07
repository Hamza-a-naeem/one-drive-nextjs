# OneDrive to S3 Export

## How to run

Install dependencies:

    npm install

Copy the example env file and fill in your Azure and AWS values:

    cp .env.example .env.local

Start Redis:

    docker compose up -d

Run the app (two terminals):

    npm run dev
    npm run worker

Open http://localhost:3000

Only run one worker process at a time.

## Routes

- GET /api/auth/login — start Microsoft login
- GET /api/auth/callback — OAuth callback
- POST /api/auth/logout — sign out
- GET /api/auth/me — current user
- GET /api/files — list OneDrive root files
- POST /api/export — start export (admin)
- GET /api/export/list — export history
- GET /api/export/[jobId] — single export status

## Project layout

src/app
  page.tsx — main dashboard
  layout.tsx — root layout
  globals.css — styles
  api/auth/login/route.ts
  api/auth/callback/route.ts
  api/auth/logout/route.ts
  api/auth/me/route.ts
  api/files/route.ts
  api/export/route.ts
  api/export/list/route.ts
  api/export/[jobId]/route.ts

src/components
  Dashboard.tsx — main UI
  ExportStatusBadge.tsx — status badge and progress bar

src/lib
  config.ts — env config
  redis.ts — redis client
  session.ts — auth sessions
  onedrive.ts — Microsoft Graph API
  s3.ts — S3 uploads
  queue.ts — BullMQ queue
  jobs.ts — export job state in redis

src/worker
  exportWorker.ts — background export worker

src/types
  index.ts — shared types

src/loadEnv.ts — loads .env.local for the worker

Root files:
  .env.example — env template
  docker-compose.yml — redis
  package.json — scripts and dependencies
