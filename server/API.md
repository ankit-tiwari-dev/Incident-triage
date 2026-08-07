# Incident Triage API Documentation & Postman Manual Testing Guide

Base URL: `http://localhost:5000/api/incidents`

---

## Quick Reference Table

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/incidents` | Create a new incident |
| `GET` | `/api/incidents` | List incidents (supports search & filters) |
| `GET` | `/api/incidents/summary` | Get aggregated metric summary counts |
| `PATCH` | `/api/incidents/:id/status` | Update status (Optimistic Concurrency Control) |

---

## 1. Create Incident

Creates a new incident. Automatically initializes with `status: "open"` and `version: 1`.

- **Method**: `POST`
- **URL**: `http://localhost:5000/api/incidents`
- **Headers**:
  ```http
  Content-Type: application/json
  ```

### Request Body Example

```json
{
  "title": "Payment Gateway Timeout",
  "service": "payment-service",
  "severity": "P0"
}
```

#### Allowed `severity` values:
`"P0"`, `"P1"`, `"P2"`, `"P3"`

---

### Success Response (`201 Created`)

```json
{
  "id": "66b3d1e2f4a5b6c7d8e9f012",
  "title": "Payment Gateway Timeout",
  "normalizedTitle": "payment gateway timeout",
  "service": "payment-service",
  "normalizedService": "payment-service",
  "severity": "P0",
  "status": "open",
  "version": 1,
  "createdAt": "2026-08-07T12:00:00.000Z",
  "updatedAt": "2026-08-07T12:00:00.000Z"
}
```

---

### Error Responses

#### A. Duplicate Unresolved Incident (`409 Conflict`)
Occurs if an active (`open` or `investigating`) incident already exists with the same normalized title and service name (ignoring casing and whitespace).

```json
{
  "code": "DUPLICATE_INCIDENT",
  "message": "An unresolved incident already exists for this service with the same title."
}
```

#### B. Validation Error (`400 Bad Request`)
Occurs if required fields are missing, empty, or have invalid enum values.

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Title cannot be empty"
}
```

---

## 2. List & Filter Incidents

Retrieves incidents sorted by creation date descending (`createdAt: -1`). Supports optional search and status/severity filters.

- **Method**: `GET`
- **URL**: `http://localhost:5000/api/incidents`
- **Query Parameters (Optional)**:

| Parameter | Type | Description | Example |
|---|---|---|---|
| `search` | string | Case-insensitive title search (max 100 chars, regex escaped) | `payment` |
| `status` | string | Filter by status (`open`, `investigating`, `resolved`) | `open` |
| `severity` | string | Filter by severity (`P0`, `P1`, `P2`, `P3`) | `P0` |

### Example Request URLs

1. **Get All Incidents**:
   `GET http://localhost:5000/api/incidents`
2. **Search by Title**:
   `GET http://localhost:5000/api/incidents?search=payment`
3. **Filter by Status & Severity**:
   `GET http://localhost:5000/api/incidents?status=open&severity=P0`
4. **Combined Search & Filter**:
   `GET http://localhost:5000/api/incidents?search=gateway&status=investigating&severity=P1`

---

### Success Response (`200 OK`)

```json
[
  {
    "id": "66b3d1e2f4a5b6c7d8e9f012",
    "title": "Payment Gateway Timeout",
    "normalizedTitle": "payment gateway timeout",
    "service": "payment-service",
    "severity": "P0",
    "status": "open",
    "version": 1,
    "createdAt": "2026-08-07T12:00:00.000Z",
    "updatedAt": "2026-08-07T12:00:00.000Z"
  }
]
```

---

## 3. Get Incident Metric Summary

Returns real-time aggregated counts for dashboard metric cards.

- **Method**: `GET`
- **URL**: `http://localhost:5000/api/incidents/summary`

---

### Success Response (`200 OK`)

```json
{
  "total": 12,
  "open": 5,
  "investigating": 4,
  "resolved": 3,
  "combinedP0P1": 6
}
```

---

## 4. Update Incident Status (Optimistic Concurrency Control)

Updates the status of an incident. Requires passing the current `version` for optimistic concurrency protection.

- **Method**: `PATCH`
- **URL**: `http://localhost:5000/api/incidents/:id/status`
- **Headers**:
  ```http
  Content-Type: application/json
  ```

### Request Body Example

```json
{
  "status": "investigating",
  "version": 1
}
```

---

### Enforced State Transition Rules

| Current Status | Allowed Target Statuses |
|---|---|
| `open` | `investigating` |
| `investigating` | `resolved` |
| `resolved` | `investigating` (Re-open) |

---

### Success Response (`200 OK`)

Increments `version` by 1 upon successful update.

```json
{
  "id": "66b3d1e2f4a5b6c7d8e9f012",
  "title": "Payment Gateway Timeout",
  "normalizedTitle": "payment gateway timeout",
  "service": "payment-service",
  "normalizedService": "payment-service",
  "severity": "P0",
  "status": "investigating",
  "version": 2,
  "createdAt": "2026-08-07T12:00:00.000Z",
  "updatedAt": "2026-08-07T12:05:00.000Z"
}
```

---

### Error Responses

#### A. Outdated Version / Version Conflict (`409 Conflict`)
Occurs if the `version` sent in request body does not match the current version in database.

```json
{
  "code": "OUTDATED_VERSION",
  "message": "This incident has been modified by another request. Please refresh and try again."
}
```

#### B. Invalid State Transition (`400 Bad Request`)
Occurs if state transition violates status rules (e.g., trying `open` → `resolved`).

```json
{
  "code": "INVALID_STATUS_TRANSITION",
  "message": "Invalid status transition from 'open' to 'resolved'."
}
```

#### C. Re-Open Duplicate Conflict (`409 Conflict`)
Occurs if attempting to re-open (`resolved` → `investigating`) when another active unresolved incident with the same title and service exists.

```json
{
  "code": "DUPLICATE_INCIDENT",
  "message": "Cannot re-open incident because an active unresolved incident with the same title and service already exists."
}
```

#### D. Incident Not Found (`404 Not Found`)

```json
{
  "code": "INCIDENT_NOT_FOUND",
  "message": "Incident not found"
}
```

---

## Recommended Step-by-Step Postman Manual Testing Flow

### Step 1: Create an Incident
- **POST** `http://localhost:5000/api/incidents`
- **Body**:
  ```json
  {
    "title": "Database Connection Pool Exhaustion",
    "service": "auth-db",
    "severity": "P1"
  }
  ```
- **Copy the returned `"id"` from response** (e.g. `66b3...`). Note that `"version"` is `1` and `"status"` is `"open"`.

---

### Step 2: Test Duplicate Unresolved Prevention
- **POST** `http://localhost:5000/api/incidents` with normalized duplicate title/service:
- **Body**:
  ```json
  {
    "title": "  database connection pool exhaustion  ",
    "service": "AUTH-DB",
    "severity": "P0"
  }
  ```
- **Expect**: `409 Conflict` with `"code": "DUPLICATE_INCIDENT"`.

---

### Step 3: Test Invalid Status Transition
- **PATCH** `http://localhost:5000/api/incidents/<ID>/status`
- **Body**:
  ```json
  {
    "status": "resolved",
    "version": 1
  }
  ```
- **Expect**: `400 Bad Request` with `"code": "INVALID_STATUS_TRANSITION"`.

---

### Step 4: Valid Transition to Investigating
- **PATCH** `http://localhost:5000/api/incidents/<ID>/status`
- **Body**:
  ```json
  {
    "status": "investigating",
    "version": 1
  }
  ```
- **Expect**: `200 OK`. Notice response `"version"` is now `2`.

---

### Step 5: Test Outdated Version Conflict
- Repeat **PATCH** `http://localhost:5000/api/incidents/<ID>/status` with outdated `"version": 1`:
- **Body**:
  ```json
  {
    "status": "resolved",
    "version": 1
  }
  ```
- **Expect**: `409 Conflict` with `"code": "OUTDATED_VERSION"`.

---

### Step 6: Valid Transition to Resolved
- **PATCH** `http://localhost:5000/api/incidents/<ID>/status` using correct `"version": 2`:
- **Body**:
  ```json
  {
    "status": "resolved",
    "version": 2
  }
  ```
- **Expect**: `200 OK`. Notice response `"version"` is now `3`.

---

### Step 7: Verify Summary Metrics Update
- **GET** `http://localhost:5000/api/incidents/summary`
- **Expect**: `200 OK` with updated count metrics reflecting the resolved incident.
