# Software Requirements Specification

**Project:** Task & Team Collaboration Management Web Application  
**Architecture:** Monorepo (`/client`, `/server`, `/docs`) — React (Vite), Node.js/Express, MongoDB Atlas

---

## 1. User Roles

| Role | Description | Assignment Rule |
| --- | --- | --- |
| **Admin** | System administrator with full access to users, projects, and tasks. | Assigned via database seed or promoted by another Admin. |
| **Manager** | Project owner who manages their own projects, project members, and tasks within those projects. | Promoted by an Admin. |
| **Team Member** (`member`) | Collaborator who views assigned projects/tasks and updates status on tasks assigned to them. | Default role for all public registrations. |

---

## 2. Functional Requirements

### Authentication & Account Access
- **FR1 — Public Registration:** Users can register with name, email, and password. All publicly registered accounts are strictly assigned the `member` role.
- **FR2 — Login:** Registered and active users can log in with email and password to receive a signed JWT.
- **FR3 — Logout:** Authenticated users can log out, clearing client-side session state and redirecting to the login page.
- **FR4 — Current User Session:** The app fetches and persists the authenticated user profile via Context API and blocks access for inactive (`isActive: false`) accounts.

### User Management (Admin Only)
- **FR5 — List Users:** Admins can view a list of all registered users (excluding `passwordHash`) with role and active status.
- **FR6 — Update User Role:** Admins can promote or demote users between `admin`, `manager`, and `member`.
- **FR7 — Activate / Deactivate User:** Admins can activate or deactivate user accounts. Deactivated users cannot log in or use protected endpoints.
- **FR8 — Member Directory Lookup:** Admins and Managers can retrieve active users (minimal fields: id, name, email, role) when adding members to a project or assigning tasks.

### Project Management
- **FR9 — Create Project:** Admins and Managers can create projects with name, description, status (`active`, `on-hold`, `completed`), and due date. The creator becomes the project `owner`.
- **FR10 — View Projects:** Users see projects scoped by role — Admins see all, Managers see their own projects, and Team Members see only projects where they are listed in `members`.
- **FR11 — Project Details:** Authorized users can view a project's metadata, owner, members, and associated tasks.
- **FR12 — Edit Project:** Admins can edit any project; Managers can edit only projects they own.
- **FR13 — Delete Project:** Admins can delete any project; Managers can delete only projects they own. Associated tasks are handled consistently on deletion (cascade delete).
- **FR14 — Manage Project Members:** Admins (any project) and Managers (own projects only) can add or remove users in `project.members`.

### Task Management
- **FR15 — Create Task:** Admins (any project) and Managers (own projects only) can create tasks with title, description, project, assignee, priority (`low`, `medium`, `high`), status (`todo`, `in-progress`, `completed`), and due date.
- **FR16 — View Tasks:** Admins view all tasks; Managers view tasks inside their own projects; Team Members view only tasks assigned to them.
- **FR17 — Filter & Search Tasks:** Users can filter visible tasks by status, priority, project, or search text (within their role-scoped dataset).
- **FR18 — Edit Task:** Admins (any task) and Managers (tasks in own projects only) can edit task details, priority, due date, assignee, and status.
- **FR19 — Update Task Status (Team Member):** Team Members can update **only** the `status` field (`todo`, `in-progress`, `completed`) of tasks assigned to them.
- **FR20 — Delete Task:** Admins (any task) and Managers (tasks in own projects only) can delete tasks.

### Dashboard & Validation
- **FR21 — Role-Scoped Dashboard:** Authenticated users view summary metrics (project counts, task counts by status/priority, upcoming/overdue tasks) filtered to their permissions.
- **FR22 — Form & Request Validation:** Client forms validate inputs inline before submission; server endpoints independently validate payloads with `express-validator` or `zod`.

---

## 3. Non-Functional Requirements

### Security
- **NFR1 — Password Hashing:** Store passwords exclusively as `bcrypt` hashes; never return `passwordHash` in any API response.
- **NFR2 — Authentication & RBAC Enforcement:** Protect all private API routes with JWT verification and enforce role/ownership authorization strictly on the server (never rely on UI hiding alone).
- **NFR3 — Secrets Management:** Keep credentials, MongoDB URI, and JWT secret exclusively in `.env` files. Provide `.env.example` templates and exclude `.env` and `node_modules` in `.gitignore`.
- **NFR4 — Safe Error Handling:** Return consistent JSON errors using proper HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`) without exposing stack traces or internal database details.
- **NFR5 — Privilege Escalation Prevention:** Ignore or reject role fields during public registration and block unauthorized field mutations (e.g., Team Members editing fields other than `status`).

### Performance
- **NFR6 — Database Indexing:** Maintain indexes on `User.email` (unique), `Task.project`, `Task.assignee`, and `Task.status` to optimize lookups and filtering.
- **NFR7 — Efficient Queries:** Return only required fields (using Mongoose projections) and use targeted `populate()` calls to minimize payload size.

### Responsiveness
- **NFR8 — Multi-Device Support:** UI adapts cleanly across desktop, tablet, and mobile viewports using Tailwind CSS responsive utilities.
- **NFR9 — Mobile Navigation:** Sidebar navigation collapses into a toggleable drawer/hamburger menu on small screens.

### Usability & Maintainability
- **NFR10 — Clear Feedback:** Display inline validation messages, loading indicators, empty states, and confirmation dialogs for destructive actions.
- **NFR11 — Modular Codebase:** Organize frontend and backend into small, readable, commented files with reusable UI components and consistent naming.
- **NFR12 — Accessibility Basics:** Use semantic HTML, labeled form inputs, keyboard-focusable controls, and sufficient text contrast.

---

## 4. Permission Matrix (Role vs. Action)

| Action | Admin | Manager | Team Member |
| --- | :---: | :---: | :---: |
| Register / Login / Logout | Yes | Yes | Yes |
| View own dashboard | Yes (all data) | Yes (own projects) | Yes (assigned items) |
| List all users | Yes | No *(active lookup only)* | No |
| Change user role | Yes | No | No |
| Activate / deactivate user | Yes | No | No |
| Create project | Yes | Yes | No |
| View projects | All | Own projects only | Member projects only |
| Edit project | Any | Own projects only | No |
| Delete project | Any | Own projects only | No |
| Add / remove project members | Any project | Own projects only | No |
| Create task | Any project | Own projects only | No |
| View tasks | All | Tasks in own projects | Assigned tasks only |
| Edit task details / assignee / priority | Any task | Tasks in own projects | No |
| Update task status | Any task | Tasks in own projects | Assigned tasks only |
| Delete task | Any task | Tasks in own projects | No |

---

## 5. In-App Notification Triggers

All notifications are scoped per recipient (`recipient = req.user._id`), exclude self-actions (`recipient !== actor`), and auto-expire after **60 days** via a MongoDB TTL index.

| Event | Trigger Type | Recipient(s) |
| --- | --- | --- |
| Task created with assignee or reassigned | `task_assigned` | New assignee |
| Task assignee changed or cleared | `task_unassigned` | Previous assignee |
| Task title, priority, or due date updated | `task_updated` | Current assignee |
| Task deleted | `task_deleted` | Assignee (if any) |
| Task status updated by someone other than owner | `task_status_changed` | Project owner |
| Member added to project | `project_member_added` | Added member |
| Member removed from project | `project_member_removed` | Removed member |
| Project owner set or changed by admin | `project_owner_assigned` | New project manager |
| New user registered | `user_registered` | All active admins |
| User role changed by admin | `user_role_changed` | Updated user |
