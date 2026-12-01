# Prep Scrapbook

A full-stack MERN interview preparation tracker built for final-year CS students preparing for SWE, Backend, and Full-Stack placements and off-campus drives—styled as a tactile, handmade **scrapbook & study notebook**.

## Monorepo Structure

```
.
├── client/          # Vite + React 19 + TypeScript + Tailwind v4 + Framer Motion + Recharts
├── server/          # Node.js + Express + TypeScript + Mongoose + Argon2 + Pino + Zod
├── shared/          # Shared TypeScript types, Zod schemas, and canonical roadmap seed
├── docker-compose.yml
├── eslint.config.mjs
├── .prettierrc
└── package.json     # npm workspaces & root scripts
```

## Quick Start (Local Development)

1. **Install dependencies & build shared types**:
   ```bash
   npm install
   npm run build --workspace=shared
   ```

2. **Configure environment files**:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   - Point `MONGODB_URI` in `server/.env` to local MongoDB (`mongodb://127.0.0.1:27017/prep-scrapbook`) or MongoDB Atlas.
   - If neither local `mongod` nor Docker is running, set `USE_MEMORY_MONGO=true` (or run `npm run dev:mem`) to spin up an automatic development MongoDB instance via `mongodb-memory-server`.

3. **Seed the roadmap (and optional first admin)**:
   ```bash
   npm run seed
   ```

4. **Start both client and server**:
   ```bash
   npm run dev
   ```
   - Client: `http://localhost:5173`
   - API server: `http://localhost:4000`

5. **Run tests & lint**:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Docker Compose

```bash
docker compose up --build
```
Starts `mongo` (`27017`), `server` (`4000`), and `client` (`5173` -> Nginx serving the built Vite SPA).

## Environment Variables

### Server (`server/.env`)
| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | `development` \| `test` \| `production` | `development` |
| `PORT` | Express HTTP port | `4000` |
| `MONGODB_URI` | MongoDB / Atlas connection string | `mongodb://127.0.0.1:27017/prep-scrapbook` |
| `USE_MEMORY_MONGO` | `true` to use `mongodb-memory-server` in dev | `false` |
| `JWT_ACCESS_SECRET` | Secret for 15-min access tokens (32+ chars in prod) | dev default |
| `JWT_REFRESH_SECRET` | Secret for 7-day refresh cookies (32+ chars in prod) | dev default |
| `CLIENT_ORIGIN` | Comma-separated strict CORS allow-list | `http://localhost:5173` |
| `ADMIN_EMAIL` | Email promoted/created as `admin` on register or seed | `admin@prepscrapbook.dev` |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth client ID (hidden if empty) | `""` |
| `GOOGLE_CLIENT_SECRET` | Optional Google OAuth client secret | `""` |
| `GOOGLE_REDIRECT_URI` | Google OAuth callback URL | `http://localhost:4000/api/auth/google/callback` |
| `AUTH_RATE_LIMIT_MAX` | Max auth requests per 15-min window | `60` |

### Client (`client/.env`)
| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | API base URL (leave empty in Vite dev to use `/api` proxy) | `""` |

## Creating the First Admin

There are two ways:
1. Set `ADMIN_EMAIL=you@example.com` in `server/.env` and **register** with that exact email at `/register`.
2. Or run `npm run seed` with `ADMIN_EMAIL` (and optional `ADMIN_PASSWORD`) set—this idempotently creates or promotes that account to `role: "admin"` and seeds `RoadmapTemplate v1`.

## API Overview

All errors use `{ error: { code, message } }`.

- **Auth (`/api/auth`)**
  - `GET /config` — reports optional OAuth flags (`{ googleEnabled }`)
  - `POST /register` — create account, hash password with Argon2id, issue access JWT + httpOnly refresh cookie
  - `POST /login` — authenticate (locks account for 15 min after 5 failed attempts)
  - `POST /refresh` — rotates refresh cookie (requires `X-Requested-With` CSRF header; revokes whole family on reuse)
  - `POST /logout` / `POST /logout-all` — revoke current session or all sessions
  - `POST /forgot-password` / `POST /reset-password` — 30-min one-time SHA-256 hashed token flow (prints link to console in dev)
  - `GET /google`, `GET /google/callback` — optional OAuth flow when env vars are set
- **Roadmap & Dashboard**
  - `GET /api/roadmap` — returns active versioned roadmap with `ETag` + `Cache-Control` and in-memory server cache
  - `GET /api/dashboard` — single-call precomputed overall %, per-track %, per-phase %, 12-week heatmap, current & longest streak, weekly count vs goal, and next 5 `MUST` items
- **Progress (`/api/progress`)**
  - `GET /` — user's progress document
  - `PATCH /items` — batched atomic `$set` / `$unset` on `done.<itemId>`, automatic `phaseCompletedAt`, and `$inc` on `activity`
  - `PATCH /phase/:phaseId` — atomic updates for `notes.<phaseId>`, `dsaSolved.<phaseId>`, and `phaseCompletedAt.<phaseId>`
- **Profile & Backup (`/api/profile`)**
  - `GET /`, `PATCH /` — profile fields, scrapbook sticker or `<= 200 KB` uploaded data URL avatar, theme
  - `POST /password` — verify current password & update
  - `GET /export`, `POST /import` — JSON export & validated import
  - `DELETE /` — permanently deletes user, progress, activity, refresh tokens, and reset tokens
- **Admin (`/api/admin`, requires `role: "admin"`)**
  - `GET /stats` — total users, 7-day active users, per-phase average completion, most-skipped topics
  - `GET /roadmap`, `PUT /roadmap` — edit & publish new versioned roadmap templates

## MongoDB Schema & Indexes

- **`users`**: `_id`, `name`, `email`, `passwordHash`, `role`, `profile`, `failedLogins`, `lockUntil`, `createdAt`, `updatedAt`
  - Indexes: `{ email: 1 }` (unique), `{ createdAt: -1 }`
- **`refreshTokens`**: `userId`, `familyId`, `tokenHash`, `expiresAt`, `revokedAt`, `createdAt`
  - Indexes: `{ tokenHash: 1 }` (unique), `{ userId: 1 }`, `{ familyId: 1 }`, `{ expiresAt: 1 }` (`expireAfterSeconds: 0` TTL)
- **`passwordResets`**: `userId`, `tokenHash`, `expiresAt`, `usedAt`, `createdAt`
  - Indexes: `{ tokenHash: 1 }` (unique), `{ expiresAt: 1 }` (`expireAfterSeconds: 0` TTL)
- **`roadmapTemplates`**: `version`, `isActive`, `tracks`, `createdAt`, `updatedAt`
  - Indexes: `{ version: 1 }` (unique), `{ isActive: 1, version: -1 }`
- **`progress`**: one document per user — `userId`, `templateVersion`, `done`, `notes`, `dsaSolved`, `phaseCompletedAt`, `updatedAt`
  - Indexes: `{ userId: 1 }` (unique)
- **`activity`**: `userId`, `day` (`YYYY-MM-DD` in user timezone), `count`
  - Indexes: `{ userId: 1, day: 1 }` (unique compound)

## Security Notes

- Passwords hashed with `argon2id`.
- Access tokens (15m) live only in JS memory (`Authorization: Bearer`); refresh tokens (7d) live in `httpOnly`, `SameSite=Strict`, `Secure` (in production) cookies scoped to `/api/auth`.
- Refresh tokens are SHA-256 hashed in MongoDB and rotated on every use; presenting a previously rotated token revokes the entire `familyId`.
- `/api/auth/refresh` enforces a custom `X-Requested-With` header against CSRF.
- Every user-data read/write uses `req.user.userId` from the verified JWT—never from request body or URL params.
- Express hardens traffic with `helmet`, strict `CORS` allow-list, `express-rate-limit` on auth routes, `express-mongo-sanitize`, `compression`, and `320kb` JSON body limit.
