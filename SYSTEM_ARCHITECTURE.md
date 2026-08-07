# System Architecture

This document describes the architecture of the Incident Triage Dashboard: its runtime components, data flow, business rules, error handling, and test boundaries.

## 1. Architectural goals

The application is intentionally small, but its responsibilities are separated so that UI concerns, HTTP concerns, business rules, and persistence do not become coupled.

- **Frontend:** React + TypeScript presents the dashboard and manages UI/form state.
- **Backend:** Express + TypeScript owns HTTP APIs and validates all incoming data.
- **Business rules:** the service layer enforces incident lifecycle, duplicate prevention, and optimistic concurrency rules.
- **Persistence:** Mongoose encapsulates MongoDB access and database-level uniqueness.
- **No authentication:** deliberately excluded by the assignment scope.

## 2. Runtime overview

```mermaid
flowchart LR
  U[User in browser] --> FE[React + Vite client\nlocalhost:3000]
  FE -->|/api requests via Vite proxy| API[Express API\nlocalhost:5000]
  API --> R[Routes]
  R --> C[Controllers]
  C --> S[Incident service\nbusiness rules]
  S --> V[Zod validation]
  S --> REPO[Incident repository]
  REPO --> M[Mongoose incident model]
  M --> DB[(MongoDB)]
  API --> EH[Global error handler]
  EH -->|consistent JSON error| FE
```

During development, Vite proxies client-side `/api/...` requests to the Express server. This keeps the React API client independent of a hard-coded backend URL.

## 3. Frontend architecture

```mermaid
flowchart TD
  APP[App.tsx] --> HOOK[useIncidents hook]
  HOOK --> API[services/api.ts]
  API --> HTTP[fetch /api/incidents]
  APP --> NAV[Navbar]
  APP --> SUMMARY[SummaryCards]
  APP --> FILTERS[IncidentFilterBar]
  APP --> TABLE[IncidentTable]
  APP --> MODAL[CreateIncidentModal]
  APP --> TOAST[NotificationBanner]
```

### Components

| Area | Responsibility |
|---|---|
| `App.tsx` | Composes the dashboard and passes state/actions to presentation components. |
| `services/api.ts` | Central fetch client. Converts API failures into typed `ApiError` objects and supplies useful offline/server messages. |
| `hooks/useIncidents.ts` | Owns server state, filters, loading state, modal state, toasts, fetch debounce, create actions, and status-update actions. |
| `IncidentFilterBar` | Controls title search, status filter, severity filter, and reset action. |
| `IncidentTable` | Renders table/loading/empty states and exposes only valid status action buttons. |
| `CreateIncidentModal` | Maintains form state and performs basic client-side required-field checks. Backend remains authoritative. |
| `NotificationBanner` | Shows success/error feedback, supports manual close, and auto-dismisses after five seconds. |

### Frontend state flow

`useIncidents` is the single owner of dashboard server state. On initial load and whenever filters change, it requests the current incident list and backend summary in parallel. Search is debounced by 300 ms to avoid one request per keystroke.

```mermaid
sequenceDiagram
  participant User
  participant Filter as Filter bar
  participant Hook as useIncidents
  participant API as API client
  participant Server as Express API

  User->>Filter: types search / changes filter
  Filter->>Hook: update filter state
  Hook->>Hook: wait 300 ms
  Hook->>API: getIncidents(filters) + getSummary()
  API->>Server: GET /api/incidents?... and GET /summary
  Server-->>API: incidents + summary JSON
  API-->>Hook: typed results
  Hook-->>User: updated table and cards
```

Errors do not reset `incidents`, search text, or filters. The hook replaces only the toast state, so the current page context remains visible as required by the assignment.

## 4. Backend architecture

```mermaid
flowchart TD
  ROUTE[Express route] --> CONTROLLER[Controller]
  CONTROLLER --> SERVICE[IncidentService]
  SERVICE --> VALIDATION[Zod schemas]
  SERVICE --> REPOSITORY[IncidentRepository]
  REPOSITORY --> MODEL[IncidentModel]
  MODEL --> MONGO[(MongoDB)]
  CONTROLLER -. errors .-> ERROR[Global error handler]
  SERVICE -. AppError .-> ERROR
  ERROR --> RESPONSE[code + message JSON]
```

### Layer responsibilities

| Layer | Location | Responsibility |
|---|---|---|
| Routes | `server/src/routes` | Maps HTTP method/path to a controller method. |
| Controllers | `server/src/controllers` | Extracts request data, invokes a service, and returns HTTP JSON responses. |
| Services | `server/src/services` | Implements domain/business rules. No route handler contains duplicate, transition, or version logic. |
| Validation | `server/src/validation` | Zod schemas validate create payloads, update payloads, queries, and MongoDB ObjectId format. |
| Repositories | `server/src/repositories` | Performs database reads/writes and filter/sort queries. |
| Models | `server/src/models` | Defines Mongoose schema, timestamps, response serialization, normalization fields, and indexes. |
| Errors | `server/src/errors`, `server/src/middlewares` | Uses `AppError` and one global handler to keep failures consistent. |

## 5. API surface

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/incidents` | Creates an incident with default `open` status and version `1`. |
| `GET` | `/api/incidents` | Returns newest-first incidents, with optional `search`, `status`, and `severity`. |
| `GET` | `/api/incidents/summary` | Returns backend-calculated counts. |
| `PATCH` | `/api/incidents/:id/status` | Changes status only when transition and version rules are satisfied. |

For request and response examples, see [API.md](./API.md).

## 6. Incident data model

```mermaid
erDiagram
  INCIDENT {
    ObjectId _id PK
    string title
    string normalizedTitle
    string service
    string normalizedService
    string severity
    string status
    number version
    date createdAt
    date updatedAt
  }
```

The API serializes MongoDB `_id` as `id` and hides `_id` and `__v` from JSON responses.

### Important fields

| Field | Description |
|---|---|
| `title`, `service` | User-facing incident identifiers. Stored trimmed. |
| `normalizedTitle`, `normalizedService` | `trim().toLowerCase()` values used for duplicate prevention. |
| `severity` | One of `P0`, `P1`, `P2`, `P3`. |
| `status` | One of `open`, `investigating`, `resolved`. |
| `version` | Optimistic concurrency number; starts at `1` and increments on status updates. |
| `createdAt`, `updatedAt` | Automatically managed Mongoose timestamps. |

## 7. Core business rules

### Status lifecycle

```mermaid
stateDiagram-v2
  [*] --> open: create incident\nversion = 1
  open --> investigating
  investigating --> resolved
  resolved --> investigating: re-open
```

Every other transition is rejected with `400 INVALID_STATUS_TRANSITION`.

### Duplicate prevention

An incident is a duplicate only when all three conditions are true:

1. normalized title matches;
2. normalized service matches; and
3. an existing matching incident is unresolved (`open` or `investigating`).

The model defines a MongoDB **partial unique index** over:

```text
normalizedTitle + normalizedService
```

The index only applies when status is `open` or `investigating`. This makes concurrent create requests safe: MongoDB returns an `E11000` duplicate-key error, which the service maps to `409 DUPLICATE_INCIDENT`.

A same-title/service incident can be created after the original is resolved. If the original is later re-opened while another matching unresolved incident exists, the application rejects the re-open with `409 DUPLICATE_INCIDENT`; this prevents two unresolved matching records.

### Optimistic concurrency

```mermaid
sequenceDiagram
  participant A as Browser A
  participant B as Browser B
  participant API as API
  participant DB as MongoDB

  A->>API: PATCH status, version 1
  B->>API: PATCH status, version 1
  API->>DB: update where _id + version = 1
  DB-->>API: one update succeeds, version becomes 2
  API-->>A: 200 updated incident
  API->>DB: update where _id + version = 1
  DB-->>API: no matching record
  API-->>B: 409 OUTDATED_VERSION
```

The current version is checked before transition validation. Therefore a stale client consistently receives `409 OUTDATED_VERSION` instead of a misleading transition error.

## 8. Validation and errors

All backend errors use the same JSON structure:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Title cannot be empty"
}
```

| Condition | HTTP status | Error code |
|---|---:|---|
| Required field missing, invalid severity/status/query, malformed Mongo ID | 400 | `VALIDATION_ERROR` |
| Unsupported state transition | 400 | `INVALID_STATUS_TRANSITION` |
| Valid-format but unknown incident ID | 404 | `INCIDENT_NOT_FOUND` |
| Matching unresolved incident or duplicate-key race | 409 | `DUPLICATE_INCIDENT` |
| Stale version or concurrent status write | 409 | `OUTDATED_VERSION` |
| Unexpected unhandled failure | 500 | `INTERNAL_SERVER_ERROR` |

## 9. Security and configuration boundaries

- `server/.env` is ignored by Git. Use [`server/.env.example`](./server/.env.example) as the template.
- CORS allows the configured `CORS_ORIGIN`, defaulting to `http://localhost:3000`; it does not use wildcard origin while credentials are enabled.
- Connection logs do not print any part of the MongoDB URI.
- User-provided search is limited to 100 characters and regex-escaped before MongoDB querying.
- Request bodies are limited to 16 KB.
- Authentication is intentionally excluded by the assignment; it must be added before treating the project as a production multi-user system.

## 10. Testing strategy

```mermaid
flowchart LR
  UNIT[Vitest unit tests\nservice rules] --> BACKEND[Backend confidence]
  E2E[Playwright browser tests\nmocked API contract] --> FRONTEND[Frontend confidence]
  MANUAL[Manual test with real MongoDB\nindex + concurrent browsers] --> INTEGRATION[Deployment confidence]
```

| Test type | Tool | What it covers |
|---|---|---|
| Backend unit/regression | Vitest | Duplicate prevention, database duplicate mapping, transitions, stale versions, malformed IDs, regex safety, and query limits. |
| Browser automation | Playwright | Dashboard rendering, backend-filtered response handling, duplicate-error state preservation, successful creation feedback, and toast auto-dismiss. |
| Build/lint | TypeScript, Vite, ESLint | Type safety, production buildability, and code-quality rules. |
| Manual integration | Browser + disposable MongoDB | Real index creation, live API behavior, and two-tab concurrency behavior. |

## 11. Local development ports and commands

| Component | Default port | Command |
|---|---:|---|
| Express backend | 5000 | `cd server && npm run dev` |
| Vite frontend | 3000 | `cd client && npm run dev` |
| Backend tests | — | `cd server && npm test -- --run` |
| Playwright tests | — | Start Vite first, then `cd client && npm run test:e2e` |

Node.js 20+ is required when running Playwright.

## 12. Continuous integration

```mermaid
flowchart LR
  PUSH[Push or pull request to main] --> CI[GitHub Actions CI]
  CI --> B[Backend: npm ci, build, lint, Vitest]
  CI --> F[Frontend: npm ci, build, lint]
  F --> E2E[Install Chromium, start Vite, run Playwright]
  E2E --> RESULT[Pass or fail check]
```

The workflow is defined in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml). It provides CI quality gates only. A deployment workflow is intentionally omitted because deployment is excluded from the assignment requirements.

## 13. Known scope limits

- No authentication or authorization, as explicitly required by the assignment.
- No pagination; appropriate for the small assignment dataset, but a production incident system should add server-side pagination.
- No real-time updates; a user refresh/filter action fetches current data. WebSockets or SSE would be a future enhancement.
