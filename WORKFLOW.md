# TaskFlow — Workflow Logic & Architecture Document

## 1. Overview

TaskFlow implements a linear, role-gated approval workflow for task and booking management. Tasks move through a defined lifecycle and notifications are emitted at every state transition.

---

## 2. Role Definitions

| Role    | Capabilities |
|---------|-------------|
| **USER** | Create tasks, view/edit own tasks, receive notifications |
| **MANAGER** | All USER capabilities + approve/reject any pending task, view all tasks |
| **ADMIN** | All MANAGER capabilities + full system access |

Role assignment happens at registration time. An ADMIN can create users with any role.

---

## 3. Task Lifecycle (State Machine)

```
                  ┌─────────────────────┐
                  │    Task Created      │
                  │  (by any user)       │
                  └──────────┬──────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │    PENDING       │  ← default initial state
                    └────────┬────────┘
                             │
               ┌─────────────┴──────────────┐
               │  Manager/Admin reviews      │
               ├─────────────┬──────────────┤
               ▼             │              ▼
      ┌──────────────┐       │    ┌──────────────────┐
      │   APPROVED   │       │    │    REJECTED       │
      └──────────────┘       │    └──────────────────┘
                             │
                     (terminal states — 
                      no further transitions)
```

### Transition Rules

1. **PENDING → APPROVED**: Only a `MANAGER` or `ADMIN` may trigger this. The reviewer, timestamp, and optional comment are recorded.
2. **PENDING → REJECTED**: Only a `MANAGER` or `ADMIN` may trigger this. A rejection reason is strongly recommended and stored.
3. **APPROVED / REJECTED → (any)**: **Blocked.** Terminal states cannot be re-opened. Attempting to do so throws `IllegalStateException` (HTTP 409 Conflict).

### API Endpoint

```
PUT /api/tasks/{id}/approve
Authorization: Bearer <manager_token>

{
  "action": "APPROVE" | "REJECT",
  "comment": "Optional comment",
  "rejectionReason": "Required when REJECT"
}
```

---

## 4. Notification Workflow

Notifications are persisted to the database (console-logged at INFO level) and surfaced to users in the UI bell icon.

| Trigger | Recipients | Message |
|---------|-----------|---------|
| Task created | Assigned user | "New task 'X' has been created and is pending approval." |
| Task created | All MANAGER users | "Task 'X' (Priority: Y) requires your approval." |
| Task created | Creator (if different from assignee) | "Your task 'X' has been submitted for approval." |
| Task approved | Assigned user + creator | "Your task 'X' has been APPROVED by [Manager Name]." |
| Task rejected | Assigned user + creator | "Your task 'X' has been REJECTED by [Manager Name]. Reason: ..." |

All notifications support read/unread state. The badge counter shows unread notifications only.

---

## 5. Role-Based Data Visibility

| Role | `GET /api/tasks` returns |
|------|--------------------------|
| USER | Only tasks where `assignedUserId = currentUser` |
| MANAGER | All tasks in the system |
| ADMIN | All tasks in the system |

This is enforced in `TaskService.getAllTasks()` via an in-memory role check (not query-level). For large datasets, consider adding a `@Query` specification filter for efficiency.

---

## 6. Authentication Flow

```
Client                          Server
  │                               │
  │── POST /api/auth/login ──────►│
  │   { username, password }      │
  │                               │── DaoAuthenticationProvider
  │                               │   (BCryptPasswordEncoder.matches)
  │◄── { token, role, ... } ──────│
  │                               │
  │── GET /api/tasks ────────────►│
  │   Authorization: Bearer <jwt> │
  │                               │── AuthTokenFilter.doFilterInternal()
  │                               │   ├─ Extract JWT from header
  │                               │   ├─ Validate signature + expiry
  │                               │   └─ Set SecurityContext
  │◄── [ ...tasks ] ─────────────│
```

- Tokens are **stateless JWTs** signed with HMAC-SHA256
- Default expiry: **24 hours** (configurable via `app.jwt.expiration`)
- No refresh token mechanism (out of scope; add as enhancement)

---

## 7. CSV Export Logic

`GET /api/tasks/export/csv` calls `TaskService.exportTasksAsCsv()`:

1. Loads tasks based on role (USER sees own, MANAGER/ADMIN see all)
2. Uses **OpenCSV** `CSVWriter` to stream rows into a `StringWriter`
3. Returns as `text/csv` with `Content-Disposition: attachment` header
4. Browser triggers native download dialog

Columns exported: `ID, Title, Description, Status, Priority, Assigned To, Created By, Scheduled Date, Created Date, Review Date, Reviewed By`

---

## 8. Calendar Query Logic

`GET /api/tasks/calendar?start=<ISO>&end=<ISO>`:

1. Queries `tasks.scheduled_date BETWEEN :start AND :end`
2. Applies role-based filter (USER sees only their own)
3. Frontend groups results by day and renders chips colour-coded by priority

---

## 9. Security Configuration Summary

| Path Pattern | Rule |
|-------------|------|
| `/api/auth/**` | Public |
| `/h2-console/**` | Public (dev only) |
| `/api/tasks/{id}/approve` | `ROLE_MANAGER` or `ROLE_ADMIN` (via `@PreAuthorize`) |
| All other `/api/**` | Authenticated |

CSRF is disabled (stateless JWT API). CORS is configured to allow `http://localhost:4200` by default; adjust `app.cors.allowed-origins` for production.

---

## 10. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| H2 default database | Zero-config demo; swap to Postgres/MySQL via one property block |
| Stateless JWT | Scales horizontally without shared session state |
| Standalone Angular components | Angular 17 best practice, no NgModule boilerplate |
| Terminal task states | Prevents double-processing; resubmit by creating a new task |
| Notification persistence | Provides audit trail and supports async delivery patterns |
| OpenCSV for export | Battle-tested, handles escaping/quoting edge cases correctly |
