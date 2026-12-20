# UI Wireframes

Low-fidelity text wireframes for core screens across the **Task & Team Collaboration Management Web Application**.

---

## Responsive Layout Note

- **Desktop (`>= 1024px`):** Fixed left sidebar (`240px`) + top header bar + scrollable main content area.
- **Tablet (`768px - 1023px`):** Compact collapsible sidebar with responsive 2-column card grids.
- **Mobile (`< 768px`):** Sidebar collapses into a **hamburger menu (`≡`)** in the top header bar that opens a slide-over navigation drawer. Tables convert to stacked cards or horizontally scrollable containers, modals span near full width, and metric cards stack in a single column.

```text
Mobile Header (< 768px):
+------------------------------------------+
| [≡]  TaskCollab             [User Avatar]|
+------------------------------------------+
  (Tapping [≡] opens slide-over drawer:
   Dashboard / Projects / Tasks / Users / Logout)
```

---

## 1. Login (`/login`)

```text
+------------------------------------------------------------------+
|                        TaskCollab                                |
|                                                                  |
|            +----------------------------------------+            |
|            |              Sign In                   |            |
|            |                                        |            |
|            |  Email                                 |            |
|            |  [ name@company.com                 ]  |            |
|            |                                        |            |
|            |  Password                              |            |
|            |  [ ••••••••••••              (show) ]  |            |
|            |                                        |            |
|            |  [ Inline error banner if 401/403   ]  |            |
|            |                                        |            |
|            |  [             Sign In              ]  |            |
|            |                                        |            |
|            |   No account? Register here            |            |
|            +----------------------------------------+            |
+------------------------------------------------------------------+
```

---

## 2. Register (`/register`)

```text
+------------------------------------------------------------------+
|                        TaskCollab                                |
|                                                                  |
|            +----------------------------------------+            |
|            |           Create Account               |            |
|            |                                        |            |
|            |  Full Name                             |            |
|            |  [ Alex Rivera                      ]  |            |
|            |                                        |            |
|            |  Email                                 |            |
|            |  [ alex@company.com                 ]  |            |
|            |                                        |            |
|            |  Password (min 8 chars)                |            |
|            |  [ ••••••••••••                     ]  |            |
|            |                                        |            |
|            |  Confirm Password                      |            |
|            |  [ ••••••••••••                     ]  |            |
|            |                                        |            |
|            |  * New accounts start as Team Member   |            |
|            |  [          Create Account          ]  |            |
|            |                                        |            |
|            |   Already registered? Sign in          |            |
|            +----------------------------------------+            |
+------------------------------------------------------------------+
```

---

## 3. Dashboard (`/dashboard`)

```text
+----------------+-------------------------------------------------+
|  TaskCollab    |  Dashboard            [Search...]   [Alex (Mgr)]|
+----------------+-------------------------------------------------+
| > Dashboard    |  Welcome back, Alex                             |
|   Projects     |                                                 |
|   Tasks        |  +-----------+ +-----------+ +-----------+ +---+|
|   Users*       |  | Projects  | | To Do     | |In Progress| |Don||
|   (*Admin)     |  |    6      | |    12     | |     5     | | 18||
|                |  +-----------+ +-----------+ +-----------+ +---+|
|                |                                                 |
|                |  +-----------------------+ +-------------------+|
|                |  | Recent Tasks          | | Active Projects   ||
|                |  | - API Auth   [High]   | | - Portal Redesign ||
|                |  | - UI Audit   [Medium] | |   (on-hold)       ||
|                |  | - DB Indexes [Low]    | | - Mobile Sync     ||
|                |  |          [View All]   | |   (active)        ||
|                |  +-----------------------+ +-------------------+|
|  [Logout]      |                                                 |
+----------------+-------------------------------------------------+
```

---

## 4. Project List (`/projects`)

```text
+----------------+-------------------------------------------------+
|  TaskCollab    |  Projects             [+ New Project*]          |
+----------------+-------------------------------------------------+
|   Dashboard    |  [Search projects...]   [Status: All v]         |
| > Projects     |                                                 |
|   Tasks        |  +--------------------+ +--------------------+  |
|   Users*       |  | Website Redesign   | | Mobile API v2      |  |
|                |  | [Active]           | | [On Hold]          |  |
|                |  | Owner: Alex R.     | | Owner: Alex R.     |  |
|                |  | Members: 4         | | Members: 3         |  |
|                |  | Due: 2026-06-30    | | Due: 2026-07-15    |  |
|                |  | [View] [Edit*]     | | [View] [Edit*]     |  |
|                |  +--------------------+ +--------------------+  |
|                |  (*Visible only to Admin / Project Owner)       |
|  [Logout]      |                                                 |
+----------------+-------------------------------------------------+
```

---

## 5. Project Details (`/projects/:id`)

```text
+----------------+-------------------------------------------------+
|  TaskCollab    |  <- Projects / Website Redesign    [Edit*] [Del]|
+----------------+-------------------------------------------------+
|   Dashboard    |  Status: [Active]   Owner: Alex R.   Due: Jun 30|
| > Projects     |  Description: Refresh marketing & client portal.|
|   Tasks        |                                                 |
|   Users*       |  +-- Members (4) -----------------[+ Add*] ----+|
|                |  | [Sam (member) x*] [Priya (member) x*]       ||
|                |  +---------------------------------------------+|
|                |                                                 |
|                |  +-- Project Tasks --------------[+ New Task*] +|
|                |  | Title         |Assignee|Priority|Status  |Act||
|                |  |---------------+--------+--------+--------+---||
|                |  | Setup Navbar  | Sam    | Medium | [ToDo v]|Ed||
|                |  | Auth API      | Priya  | High   | [Done v]|Ed||
|                |  +---------------------------------------------+|
|  [Logout]      |                                                 |
+----------------+-------------------------------------------------+
```

---

## 6. Task List (`/tasks`)

```text
+----------------+-------------------------------------------------+
|  TaskCollab    |  Tasks                          [+ New Task*]   |
+----------------+-------------------------------------------------+
|   Dashboard    |  [Search...] [Project v] [Status v] [Priority v]|
|   Projects     |                                                 |
| > Tasks        |  +---------------------------------------------+|
|   Users*       |  | Task Title    |Project |Assign|Prio|Status  ||
|                |  |---------------+--------+------+----+--------||
|                |  | Setup Navbar  |Website | Sam  |Med |[ToDo v]||
|                |  | Write Docs    |API v2  | Alex |Low |[Prog v]||
|                |  | Fix Login Bug |Website | Priya|High|[Done v]||
|                |  +---------------------------------------------+|
|                |  Note: Team Members see only assigned tasks and |
|                |  can change the Status dropdown only.           |
|  [Logout]      |                                                 |
+----------------+-------------------------------------------------+
```

---

## 7. Task Create / Edit Form (Modal)

```text
+----------------------------------------------------+
|  Create / Edit Task                           [X]  |
+----------------------------------------------------+
|  Title *                                           |
|  [ Implement role guard middleware              ]  |
|                                                    |
|  Description                                       |
|  [ Protect manager and admin routes with RBAC.  ]  |
|  [                                              ]  |
|                                                    |
|  Project *                   Assignee              |
|  [ Website Redesign     v]   [ Sam Lee          v] |
|                                                    |
|  Status                      Priority              |
|  [ To Do                v]   [ High             v] |
|                                                    |
|  Due Date                                          |
|  [ 2026-06-20           ]                          |
|                                                    |
|                          [ Cancel ]  [ Save Task ] |
+----------------------------------------------------+
```

---

## 8. Admin User Management (`/admin/users`)

```text
+----------------+-------------------------------------------------+
|  TaskCollab    |  User Management (Admin Only)                   |
+----------------+-------------------------------------------------+
|   Dashboard    |  [Search name/email...] [Role v] [Status v]     |
|   Projects     |                                                 |
|   Tasks        |  +---------------------------------------------+|
| > Users        |  | Name     | Email         | Role      |State ||
|                |  |----------+---------------+-----------+------||
|                |  | Maya Lin | maya@app.com  | [admin v] |Active||
|                |  | Alex R.  | alex@app.com  | [mgr   v] |Active||
|                |  | Sam Lee  | sam@app.com   | [member v]|Active||
|                |  | Jo Diaz  | jo@app.com    | [member v]|Inact.||
|                |  +---------------------------------------------+|
|                |  Actions column: [Deactivate / Activate] toggle |
|                |  *Admins cannot deactivate their own account.   |
|  [Logout]      |                                                 |
+----------------+-------------------------------------------------+
```
