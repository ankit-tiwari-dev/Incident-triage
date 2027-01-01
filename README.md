# Incident Triage Dashboard

**Report, track and resolve service incidents without duplicates or lost updates.** The server blocks a second report of the same problem, allows only valid status changes, and rejects an update made from an outdated copy.

[![CI](https://github.com/ankit-tiwari-dev/Incident-triage/actions/workflows/ci.yml/badge.svg)](https://github.com/ankit-tiwari-dev/Incident-triage/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[Quickstart](#quickstart) · [API reference](API.md) · [System architecture](SYSTEM_ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md)

<img alt="Dashboard with five summary counts, search and filters, and a table of incidents with severity, status, version and an action button." src=".github/assets/dashboard.png" width="100%">

## What it does

- **Blocks duplicates.** A second unresolved incident with the same title and service gets `409 Conflict`, whatever the capitals or spaces around it. A partial unique index in MongoDB enforces this too.
- **Enforces the workflow.** `open` → `investigating` → `resolved`, and a resolved incident can be re-opened to `investigating`. Anything else gets `400 Bad Request`.
- **Protects against lost updates.** Each incident has a `version`. An update sent with an old version gets `409 Conflict`, so two people cannot overwrite each other.
- **Searches and filters on the server** by title, status and severity (P0 to P3).
- **Summarises the queue:** total, open, investigating, resolved, and P0 + P1 together.

<img alt="A Duplicate Incident banner marked 409 Conflict, shown after reporting an incident that is already open." src=".github/assets/duplicate.png" width="100%">

## Stack

| Part | Technology |
|---|---|
| Client (`client/`) | React 19, TypeScript, Vite 8, Tailwind CSS 3 |
| Server (`server/`) | Node.js, Express 5, TypeScript, Zod 4 |
| Database | MongoDB with Mongoose 9 |
| Tests | Vitest (server), Playwright (client) |
| CI | GitHub Actions: build, lint and tests for both apps |

## Quickstart

You need Node.js 20 or newer and a MongoDB database, local or on Atlas.

```bash
git clone https://github.com/ankit-tiwari-dev/Incident-triage.git
cd Incident-triage
npm ci --prefix server
npm ci --prefix client
```

Copy `server/.env.example` to `server/.env` and fill it in:

| Variable | Purpose | Example |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string (required) | `mongodb://localhost:27017/incident-triage` |
| `PORT` | API port, default `5000` | `5000` |
| `CORS_ORIGIN` | Allowed client address, default `http://localhost:3000` | `http://localhost:3000` |

Start each app in its own terminal:

```bash
npm run dev --prefix server   # API on http://localhost:5000
npm run dev --prefix client   # app on http://localhost:3000
```

## Tests

```bash
cd server && npm test -- --run
```

For the browser tests, keep `npm run dev` running in `client/` and use a second terminal:

```bash
cd client
npx playwright install chromium   # first time only
npm run test:e2e
```

CI runs both suites on every pull request and every push to `main`.

## Architecture

The application follows a strict separation of concerns across both backend and frontend layers:

### Backend Structure (`/server`)
- `routes/`: Express endpoints defining route paths and HTTP verbs.
- `controllers/`: Handles HTTP requests, extracts parameters, delegates to service, and formats JSON responses.
- `services/`: Encapsulates all business logic rules (duplicate checks, status transition rules, version validation).
- `repositories/`: Data access layer abstracting database queries via Mongoose.
- `models/`: Mongoose schemas with compound indexes for normalized title and service lookups.
- `validation/`: Request payload validation powered by Zod.
- `errors/`: Custom `AppError` class and global Express error handling middleware.

### Frontend Structure (`/client`)
- `services/api.ts`: Central API client with fetch wrapper and structured `ApiError` parsing.
- `hooks/useIncidents.ts`: React hook managing server state, filters, search debouncing, and UI states.
- `components/`: Modular UI components:
  - `SummaryCards.tsx`: Displays high-level system metrics.
  - `IncidentFilterBar.tsx`: Real-time backend search and filter controls.
  - `IncidentTable.tsx`: Incident queue table with state transition action buttons.
  - `CreateIncidentModal.tsx`: Accessible dialog form for reporting new incidents.
  - `NotificationBanner.tsx`: User feedback for 409 Conflict and 400 errors without resetting UI state.

## Technical decisions

1. **Title & Service Normalization & Partial Unique Index**:
   String values are trimmed and converted to lowercase (`str.trim().toLowerCase()`) before evaluating duplicate unresolved incidents. A compound partial unique index on `{ normalizedTitle: 1, normalizedService: 1 }` with `partialFilterExpression: { status: { $in: ['open', 'investigating'] } }` enforces database-level uniqueness for active unresolved incidents.

2. **Optimistic Concurrency Control**:
   Each incident retains an integer `version` field. When a status update request is submitted (`PATCH /api/incidents/:id/status`), the client sends the expected `version`. Outdated version checks run before status transition rules to ensure concurrent/outdated updates consistently return `409 Conflict (OUTDATED_VERSION)`.

3. **Re-Open Conflict Policy**:
   If an incident is resolved, a new incident with the same title and service can be created. However, if a user attempts to re-open the resolved incident (`resolved` → `investigating`) while another active unresolved incident with the same title and service exists, the transition is rejected with `409 Conflict (DUPLICATE_INCIDENT)`.

4. **In-Memory & Vitest Testing**:
   Backend unit tests cover business service rules, optimistic concurrency precedence, duplicate detection, regex search safety, and re-open edge conflicts.

## Known limits

- There is no sign-in and there are no roles, so do not expose the app to the internet as it is.
- It is not deployed: the project runs locally.

## Possible next steps

1. **WebSocket / Real-Time SSE Updates**: Broadcast incident updates across multiple triage team dashboards in real-time.
2. **Audit Logging & Timeline History**: Track timestamped logs for every status transition and version update.
3. **Automated SLA Timers**: Highlight P0/P1 incidents that remain unresolved past designated SLA thresholds.

## License

[MIT](LICENSE)
