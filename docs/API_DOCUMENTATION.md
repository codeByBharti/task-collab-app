# API Documentation

**Base URL:** `http://localhost:5000/api`  
**Content-Type:** `application/json`  
**Authentication:** Bearer JWT in the `Authorization` header (`Authorization: Bearer <token>`)

---

## Response Format

### Success Response
```json
{
  "success": true,
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": 400,
    "message": "Validation failed.",
    "details": [
      { "field": "email", "message": "Please provide a valid email address." }
    ]
  }
}
```
*(Stack traces, `passwordHash`, and internal database errors are never returned.)*

### Pagination Metadata (List Endpoints)
```json
{
  "total": 12,
  "page": 1,
  "limit": 10,
  "totalPages": 2,
  "hasNextPage": true,
  "hasPrevPage": false
}
```

---

## Health Check

### `GET /api/health`
- **Auth:** Public
- **Success (`200 OK`):**
```json
{ "success": true, "data": { "status": "ok" } }
```

---

## Authentication (`/api/auth`)

All `/api/auth` routes are rate-limited (`429 Too Many Requests` when exceeded). Public auth routes ignore any `Authorization` header.

### `POST /api/auth/register`
- **Auth:** Public
- **Note:** Always creates the account with role `"member"` (any client-sent `role` or `isActive` is ignored).
- **Request Body:**
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "StrongPassword@1"
}
```
- **Validation:** `name` (2–80 chars), valid `email`, `password` (8–128 chars, upper, lower, digit, symbol).
- **Success (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "_id": "665f...",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "role": "member",
      "isActive": true,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  }
}
```
- **Errors:** `400` (validation failed / weak password), `409` (email already exists), `429` (rate limit).

### `POST /api/auth/login`
- **Auth:** Public
- **Request Body:**
```json
{
  "email": "alex@example.com",
  "password": "StrongPassword@1"
}
```
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "_id": "665f...",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "role": "member",
      "isActive": true
    }
  }
}
```
- **Errors:** `400` (missing/invalid email or password), `401` (`"Invalid email or password."`), `403` (`"Your account has been deactivated. Contact an administrator."`), `429`.

### `GET /api/auth/me`
- **Auth:** Required (any active role)
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "665f...",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "role": "member",
      "isActive": true
    }
  }
}
```
- **Errors:** `401` (missing/invalid/expired token), `403` (account deactivated).

---

## Users (`/api/users`)

### `GET /api/users/assignable`
- **Auth:** Required — **Roles:** `admin`, `manager` (`role=manager` is `admin` only)
- **Query Params:** `role` (`member` default | `manager`), `search`
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "users": [
      { "_id": "665f...", "name": "Aarav Patel", "email": "member1@taskcollab.demo", "role": "member", "isActive": true }
    ]
  }
}
```
- **Errors:** `400` (invalid `role` filter), `401`, `403` (member role or manager requesting `?role=manager`).

### `GET /api/users`
- **Auth:** Required — **Roles:** `admin`
- **Query Params:** `search`, `role` (`admin|manager|member`), `isActive` (`true|false`), `sort` (`name|email|role|isActive|createdAt`), `page` (default `1`), `limit` (default `10`, max `100`)
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "users": [],
    "pagination": { "total": 7, "page": 1, "limit": 10, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
  }
}
```
- **Errors:** `400`, `401`, `403`.

### `GET /api/users/:id`
- **Auth:** Required — **Roles:** `admin`
- **Success (`200 OK`):** `{ "success": true, "data": { "user": { ... } } }`
- **Errors:** `400` (invalid ObjectId), `401`, `403`, `404` (user not found).

### `PATCH /api/users/:id/role`
- **Auth:** Required — **Roles:** `admin`
- **Request Body:** `{ "role": "manager" }` (`admin | manager | member`)
- **Rule:** Admin cannot remove their own `admin` role (`400`).
- **Success (`200 OK`):** `{ "success": true, "data": { "user": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `PATCH /api/users/:id/status`
- **Auth:** Required — **Roles:** `admin`
- **Request Body:** `{ "isActive": false }` (strict boolean)
- **Rule:** Admin cannot deactivate their own account (`400`).
- **Success (`200 OK`):** `{ "success": true, "data": { "user": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

---

## Projects (`/api/projects`)

### `POST /api/projects`
- **Auth:** Required — **Roles:** `admin`, `manager`
- **Request Body:**
```json
{
  "name": "Client Portal Redesign",
  "description": "UI revamp",
  "status": "active",
  "dueDate": "2026-12-31T17:00:00.000Z",
  "owner": "665f...",
  "members": ["665f..."]
}
```
- **Rules:**
  - `owner` is honored for `admin` only (must be an active `manager` or `admin`). For `manager`, `owner` is always the creator.
  - Every ID in `members` must be an active user with role `"member"`.
  - `createdBy` is always set to the creator.
- **Success (`201 Created`):** `{ "success": true, "data": { "project": { ... } } }` (with populated `owner`, `createdBy`, `members`).
- **Errors:** `400` (validation/invalid member or owner role), `401`, `403` (member role).

### `GET /api/projects`
- **Auth:** Required — **Roles:** all (`admin`: all, `manager`: owned, `member`: member-of)
- **Query Params:** `search`, `status` (`active|on-hold|completed`), `sort` (`name|status|dueDate|createdAt|updatedAt`, prefix `-` for desc), `page`, `limit`
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "projects": [],
    "pagination": { "total": 3, "page": 1, "limit": 10, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
  }
}
```
- **Errors:** `400`, `401`.

### `GET /api/projects/:id`
- **Auth:** Required — **Roles:** `admin`, owning `manager`, or project `member`
- **Note:** For `member`, `tasksSummary` counts only their assigned tasks in this project.
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "project": {
      "_id": "665f...",
      "name": "Client Portal Redesign",
      "owner": { "_id": "...", "name": "Priya Sharma", "email": "manager1@taskcollab.demo", "role": "manager" },
      "createdBy": { "_id": "...", "name": "Priya Sharma", "email": "manager1@taskcollab.demo", "role": "manager" },
      "members": []
    },
    "tasksSummary": { "total": 4, "todo": 2, "inProgress": 1, "completed": 1, "overdue": 1 }
  }
}
```
- **Errors:** `400` (invalid ObjectId), `401`, `403`, `404`.

### `PUT /api/projects/:id`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Request Body:** Any subset of `name`, `description`, `status`, `dueDate`, `members`, `owner` (`admin` only).
- **Rule:** Removing members automatically unassigns their tasks in this project (`assignee: null`). Managers attempting to change `owner` receive `403`.
- **Success (`200 OK`):** `{ "success": true, "data": { "project": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `DELETE /api/projects/:id`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Note:** Cascade-deletes all tasks belonging to this project.
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": { "message": "Project deleted successfully.", "deletedTasksCount": 4 }
}
```
- **Errors:** `400`, `401`, `403`, `404`.

### `POST /api/projects/:id/members`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Request Body:** `{ "userId": "665f..." }` (must be active user with role `"member"`)
- **Success (`200 OK`):** `{ "success": true, "data": { "project": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `DELETE /api/projects/:id/members/:userId`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Note:** Automatically sets `assignee: null` on that user's tasks inside this project.
- **Success (`200 OK`):** `{ "success": true, "data": { "project": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

---

## Tasks (`/api/tasks`)

### `POST /api/tasks`
- **Auth:** Required — **Roles:** `admin` or owning `manager` of `project`
- **Request Body:**
```json
{
  "title": "Build API endpoint",
  "description": "Implement validation and tests",
  "project": "665f...",
  "assignee": "665f...",
  "status": "todo",
  "priority": "high",
  "dueDate": "2026-12-28T17:00:00.000Z"
}
```
- **Rule:** If `assignee` is provided, that user must be a member of `project` (`400` otherwise).
- **Success (`201 Created`):** `{ "success": true, "data": { "task": { ... } } }`
- **Errors:** `400` (missing fields / invalid enum / non-member assignee), `401`, `403`, `404`.

### `GET /api/tasks`
- **Auth:** Required — **Roles:** all (`admin`: all, `manager`: tasks in owned projects, `member`: assigned tasks only)
- **Query Params:** `search`, `status` (`todo|in-progress|completed`), `priority` (`low|medium|high`), `project`, `assignee`, `sort` (`title|status|priority|dueDate|createdAt|updatedAt`), `page`, `limit`
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "tasks": [],
    "pagination": { "total": 12, "page": 1, "limit": 10, "totalPages": 2, "hasNextPage": true, "hasPrevPage": false }
  }
}
```
- **Errors:** `400`, `401`.

### `GET /api/tasks/:id`
- **Auth:** Required — **Roles:** `admin`, owning `manager`, or task `assignee`
- **Success (`200 OK`):** `{ "success": true, "data": { "task": { ... } } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `PUT /api/tasks/:id`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Request Body:** Any subset of `title`, `description`, `project`, `assignee`, `status`, `priority`, `dueDate`.
- **Success (`200 OK`):** `{ "success": true, "data": { "task": { ... } } }`
- **Errors:** `400`, `401`, `403` (members cannot edit task details), `404`.

### `PATCH /api/tasks/:id/status`
- **Auth:** Required — **Roles:** `admin`, owning `manager`, or task `assignee`
- **Request Body:** `{ "status": "in-progress" }` (`todo | in-progress | completed`)
- **Success (`200 OK`):** `{ "success": true, "data": { "task": { ... } } }`
- **Errors:** `400`, `401`, `403` (member updating someone else's task), `404`.

### `DELETE /api/tasks/:id`
- **Auth:** Required — **Roles:** `admin` or owning `manager`
- **Success (`200 OK`):** `{ "success": true, "data": { "message": "Task deleted successfully." } }`
- **Errors:** `400`, `401`, `403`, `404`.

---

## Dashboard (`/api/dashboard`)

### `GET /api/dashboard/stats`
- **Auth:** Required — **Roles:** all (role-scoped via MongoDB aggregation)
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "totalProjects": 2,
    "openTasks": 4,
    "inProgressTasks": 2,
    "completedTasks": 2,
    "overdueTasks": 2,
    "recentTasks": []
  }
}
```
- **Errors:** `401`.

---

## Notifications (`/api/notifications`)

All notification endpoints require authentication (`authenticate`) and are strictly scoped to the authenticated user (`recipient = req.user._id`). Accessing or modifying another user's notification ID returns `404 Not Found`. Notifications auto-expire after 60 days via a MongoDB TTL index.

### `GET /api/notifications`
- **Auth:** Required (any active role)
- **Query Params:** `page` (default `1`), `limit` (default `10`, max `50`), `unread` (`true` to filter unread only)
- **Success (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "_id": "665f...",
        "type": "task_assigned",
        "message": "You were assigned: Build API endpoint",
        "isRead": false,
        "project": { "_id": "...", "name": "Client Portal Redesign" },
        "task": { "_id": "...", "title": "Build API endpoint", "status": "todo" },
        "actor": { "_id": "...", "name": "Priya Sharma", "role": "manager" },
        "createdAt": "2026-12-20T15:00:00.000Z"
      }
    ],
    "unreadCount": 1,
    "pagination": { "total": 1, "page": 1, "limit": 10, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
  }
}
```
- **Errors:** `400`, `401`.

### `GET /api/notifications/unread-count`
- **Auth:** Required (any active role)
- **Success (`200 OK`):** `{ "success": true, "data": { "count": 3 } }`
- **Errors:** `401`.

### `PATCH /api/notifications/:id/read`
- **Auth:** Required (owner of notification only)
- **Success (`200 OK`):** `{ "success": true, "data": { "notification": { ... }, "unreadCount": 2 } }`
- **Errors:** `400` (invalid ObjectId), `401`, `404` (missing or owned by another user).

### `PATCH /api/notifications/read-all`
- **Auth:** Required (any active role)
- **Success (`200 OK`):** `{ "success": true, "data": { "modifiedCount": 2, "unreadCount": 0 } }`
- **Errors:** `401`.

### `DELETE /api/notifications/:id`
- **Auth:** Required (owner of notification only)
- **Success (`200 OK`):** `{ "success": true, "data": { "message": "Notification deleted.", "unreadCount": 2 } }`
- **Errors:** `400`, `401`, `404` (missing or owned by another user).
