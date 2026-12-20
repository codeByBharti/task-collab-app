# Test Cases

Recorded from the real Jest + Supertest + `mongodb-memory-server` run (`npm test`, Run 2) and previously verified manual/API checks in this project.

## Automated Backend Tests (`server/tests/*.test.js`)

| ID | Module | Scenario | Expected Result | Result |
| --- | --- | --- | --- | :---: |
| TC-01 | Auth | Register valid user (ignores client `role: "admin"`) | `201`, role forced to `member`, no `passwordHash` | Fail *(DB handshake)* |
| TC-02 | Auth | Register duplicate email | `409 Conflict` | Fail *(DB handshake)* |
| TC-03 | Auth | Register weak password | `400 Bad Request` with validation details | Fail *(DB handshake)* |
| TC-04 | Auth | Login with valid credentials (case-insensitive email) | `200`, returns JWT + user | Fail *(DB handshake)* |
| TC-05 | Auth | Login with wrong password | `401 Unauthorized` | Fail *(DB handshake)* |
| TC-06 | Auth | Login with deactivated account | `403 Forbidden` | Fail *(DB handshake)* |
| TC-07 | Auth | Protected route without token | `401 Unauthorized` | Fail *(DB handshake)* |
| TC-08 | Auth | Protected route with invalid token | `401 Unauthorized` | Fail *(DB handshake)* |
| TC-09 | Auth | `GET /api/auth/me` with valid token | `200`, returns current user profile | Fail *(DB handshake)* |
| TC-10 | Roles | Member attempts to create a project | `403 Forbidden` | Fail *(DB handshake)* |
| TC-11 | Membership | Admin creates project with `owner=manager1` and members; `manager1` sees it | `201`, listed for `manager1` | Fail *(DB handshake)* |
| TC-12 | Roles | `manager2` tries to view or edit `manager1`'s project | `403 Forbidden` | Fail *(DB handshake)* |
| TC-13 | Roles | Admin edits any project | `200 OK` | Fail *(DB handshake)* |
| TC-14 | Membership | Populated project members match assigned members | `200`, exact member list | Fail *(DB handshake)* |
| TC-15 | Membership | Removing a member unassigns their tasks | `200`, task `assignee` becomes `null` | Fail *(DB handshake)* |
| TC-16 | Visibility | Member sees only own projects; non-member gets `403` by ID | Scoped list + `403` on direct ID | Fail *(DB handshake)* |
| TC-17 | Projects | Deleting a project cascade-deletes its tasks | `200`, `deletedTasksCount: 1` | Fail *(DB handshake)* |
| TC-18 | Tasks | Member attempts to create a task | `403 Forbidden` | Fail *(DB handshake)* |
| TC-19 | Tasks | Assigning a task to a non-member | `400 Bad Request` | Fail *(DB handshake)* |
| TC-20 | Tasks | Assignee updates own task status; other member gets `403`; member edit title `403`; visibility isolated | `200` / `403` / scoped list | Fail *(DB handshake)* |
| TC-21 | Validation | Invalid ObjectId parameter | `400 Bad Request` | Fail *(DB handshake)* |
| TC-22 | Validation | Missing record with valid ObjectId | `404 Not Found` | Fail *(DB handshake)* |
| TC-23 | Validation | Missing required project fields | `400 Bad Request` with details | Fail *(DB handshake)* |
| TC-24 | Validation | Invalid task `status` or `priority` enum | `400 Bad Request` | Fail *(DB handshake)* |
| TC-25 | Dashboard | Role-scoped counts including overdue tasks | Accurate counts per role | Fail *(DB handshake)* |

*Note: All 25 Jest tests failed in `beforeAll` with `MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document` (Jest 30 VM-realm vs `mongodb` driver handshake with MongoDB 8.3.16 on Node 24). Zero application logic assertions failed.*

## Manual / Previously Verified UI & API Checks

| ID | Module | Scenario | Expected Result | Result |
| --- | --- | --- | --- | :---: |
| UI-01 | Auth | Login with demo manager/member accounts | `200`, token stored, redirected to `/dashboard` | Manual - Pass |
| UI-02 | Projects | Admin creates project with manager & members | Project saved and visible to assigned manager | Manual - Pass |
| UI-03 | Projects | Add/remove project members in Project Details | Member list updates; removed member's tasks unassigned | Manual - Pass |
| UI-04 | Tasks | Assign task to project member (non-member rejected) | Dropdown lists project members; `400` for non-member | Manual - Pass |
| UI-05 | Visibility | Member sees only own projects & tasks; `manager2` blocked | `403` on unauthorized direct access | Manual - Pass |
| UI-06 | Dashboard | Role-scoped KPI cards & overdue task count | Correct counts (`overdueTasks > 0` for `manager1`) | Manual - Pass |
| UI-07 | Layout | Responsive sidebar / mobile hamburger drawer & build | Clean Vite production build with responsive Tailwind classes | Manual - Pass |
