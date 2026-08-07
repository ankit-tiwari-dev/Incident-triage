# Incident Triage Dashboard

A full-stack Incident Triage dashboard application built with **React**, **TypeScript**, **Node.js**, **Express**, and **MongoDB / Mongoose**.

> 📖 **Postman API Documentation**: For detailed API endpoints, HTTP methods, request/response JSON schemas, and Postman testing guide, see [API.md](./API.md).
>
> 🏗️ **System architecture**: For diagrams, request flows, data model, business rules, and test boundaries, see [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md).

---

## Features & Highlights

- **Incident Creation & Default Rules**: New incidents automatically start with `status = "open"` and `version = 1`.
- **Duplicate Prevention**: Rejects duplicate unresolved (`open` or `investigating`) incidents for the same normalized `title` and `service` name (ignores casing and whitespace). Returns `409 Conflict`.
- **Enforced Status Transitions**:
  - `open` → `investigating`
  - `investigating` → `resolved`
  - `resolved` → `investigating`
  - Invalid state transitions are rejected with `400 Bad Request`.
- **Concurrent Update Protection**: Optimistic concurrency control via `version` field. Outdated versions are rejected with `409 Conflict`.
- **Backend Search & Filtering**: Real-time title search, status filtering, and severity filtering handled entirely on the backend.
- **Backend Metric Summaries**: Calculates counts for Total, Open, Investigating, Resolved, and Combined P0/P1 incidents.
- **Automated Test Suite**: Unit/integration tests using Vitest covering business rules (duplicates, state transitions, version conflicts).

---

## Getting Started

### Prerequisites
- Node.js (v20+ required for the Playwright browser tests)
- npm

### 1. Backend Setup (`/server`)

```bash
cd server
npm install
```

Create a `.env` file inside `/server`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/incident-triage
CORS_ORIGIN=http://localhost:3000
```

Start the backend development server:
```bash
npm run dev
```

Run backend automated tests:
```bash
npm run test
```

### 2. Frontend Setup (`/client`)

```bash
cd client
npm install
npm run dev
```
Access the application at `http://localhost:3000` (or `http://localhost:5173`).

### 3. Frontend browser tests (Playwright)

Start the Vite development server first:

```bash
cd client
npm run dev
```

In a second terminal, run the automated browser tests:

```bash
cd client
npm run test:e2e
```

## Continuous Integration

GitHub Actions runs on every pull request and push to `main`. The pipeline installs dependencies with `npm ci`, builds and lints both applications, runs backend Vitest tests, and runs Playwright browser tests against the Vite client.

Deployment/CD is intentionally not configured because deployment is outside this assignment's scope.

---

## Architecture Overview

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

---

## Important Technical Decisions

1. **Title & Service Normalization & Partial Unique Index**:
   String values are trimmed and converted to lowercase (`str.trim().toLowerCase()`) before evaluating duplicate unresolved incidents. A compound partial unique index on `{ normalizedTitle: 1, normalizedService: 1 }` with `partialFilterExpression: { status: { $in: ['open', 'investigating'] } }` enforces database-level uniqueness for active unresolved incidents.

2. **Optimistic Concurrency Control**:
   Each incident retains an integer `version` field. When a status update request is submitted (`PATCH /api/incidents/:id/status`), the client sends the expected `version`. Outdated version checks run before status transition rules to ensure concurrent/outdated updates consistently return `409 Conflict (OUTDATED_VERSION)`.

3. **Re-Open Conflict Policy**:
   If an incident is resolved, a new incident with the same title and service can be created. However, if a user attempts to re-open the resolved incident (`resolved` → `investigating`) while another active unresolved incident with the same title and service exists, the transition is rejected with `409 Conflict (DUPLICATE_INCIDENT)`.

4. **In-Memory & Vitest Testing**:
   Backend unit tests cover business service rules, optimistic concurrency precedence, duplicate detection, regex search safety, and re-open edge conflicts.

---

## Known Limitations

- **No Authentication / Authorization**: Authentication and role-based access control (RBAC) were explicitly excluded per assignment requirements.

---

## Incomplete Functionality

**None** — all required core functionality (duplicate prevention, state transitions, optimistic concurrency control, search/filtering, metric summaries, responsive UI, and automated unit tests) is fully implemented, verified, and passing.

---

## Future Improvements

1. **WebSocket / Real-Time SSE Updates**: Broadcast incident updates across multiple triage team dashboards in real-time.
2. **Audit Logging & Timeline History**: Track timestamped logs for every status transition and version update.
3. **Automated SLA Timers**: Highlight P0/P1 incidents that remain unresolved past designated SLA thresholds.
