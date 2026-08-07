# Incident Triage Dashboard

A full-stack Incident Triage dashboard application built with **React**, **TypeScript**, **Node.js**, **Express**, and **MongoDB / Mongoose**.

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
- Node.js (v18+ recommended)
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
CORS_ORIGIN=*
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

1. **Title & Service Normalization**:
   String values are trimmed and converted to lowercase (`str.trim().toLowerCase()`) before evaluating duplicate unresolved incidents. A compound index on `{ normalizedTitle: 1, normalizedService: 1, status: 1 }` enables fast O(1) duplicate lookups.

2. **Optimistic Concurrency Control**:
   Each incident retains an integer `version` field. When a status update request is submitted (`PATCH /api/incidents/:id/status`), the client sends the current `version`. The update is executed using Mongoose `findOneAndUpdate({ _id: id, version: expectedVersion }, { $set: { status }, $inc: { version: 1 } })`. If another request has modified the record in the meantime, the query matches 0 documents and returns `409 Conflict`.

3. **In-Memory & Vitest Testing**:
   Backend unit tests mock the repository layer to test business service rules deterministically without requiring a live database connection during test execution.

---

## Known Limitations

- **No Authentication / Authorization**: Authentication and role-based access control (RBAC) were explicitly excluded per assignment requirements.
- **Single Region Mongo Index**: In high-throughput distributed setups, database-level unique partial indexes could be added as a secondary guarantee.

---

## Future Improvements

1. **WebSocket / Real-Time SSE Updates**: Broadcast incident updates across multiple triage team dashboards in real-time.
2. **Audit Logging & Timeline History**: Track timestamped logs for every status transition and version update.
3. **Automated SLA Timers**: Highlight P0/P1 incidents that remain unresolved past designated SLA thresholds.
