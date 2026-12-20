# Sitemap and User Flows

Visual navigation structure and core end-to-end user journeys for the **Task & Team Collaboration Management Web Application**.

---

## 1. Sitemap

```mermaid
flowchart TD
    Root["Application Root (/)"]

    subgraph Public["Public Routes"]
        Login["/login - Login Page"]
        Register["/register - Register Page"]
    end

    subgraph Protected["Authenticated App Shell (Sidebar + Topbar)"]
        Dashboard["/dashboard - Dashboard"]
        Projects["/projects - Project List"]
        ProjectDetail["/projects/:id - Project Details & Tasks"]
        Tasks["/tasks - Task List"]
        Unauthorized["/unauthorized - 403 Forbidden"]
    end

    subgraph AdminOnly["Admin-Only Route"]
        Users["/admin/users - User Management"]
    end

    NotFound["/* - 404 Not Found"]

    Root --> Login
    Root --> Register
    Login --> Dashboard
    Register --> Login

    Dashboard --> Projects
    Dashboard --> Tasks
    Dashboard --> Users

    Projects --> ProjectDetail
    ProjectDetail --> Tasks
    Protected --> Unauthorized
    Protected --> NotFound
```

---

## 2. User Flow: Login

```mermaid
flowchart TD
    Start(["Open /login"]) --> Form["Enter email and password"]
    Form --> ClientVal{"Client validation valid?"}
    ClientVal -- "No" --> ShowClientErr["Show inline field errors"]
    ShowClientErr --> Form
    ClientVal -- "Yes" --> Submit["POST /api/auth/login"]
    Submit --> CredCheck{"Valid credentials?"}
    CredCheck -- "No (401)" --> ShowAuthErr["Show invalid email or password error"]
    ShowAuthErr --> Form
    CredCheck -- "Yes" --> ActiveCheck{"User isActive == true?"}
    ActiveCheck -- "No (403)" --> ShowInactive["Show account deactivated message"]
    ActiveCheck -- "Yes" --> SaveSession["Store JWT & user in AuthContext"]
    SaveSession --> GoDash(["Redirect to /dashboard"])
```

---

## 3. User Flow: Create Project (Admin / Manager)

```mermaid
flowchart TD
    Start(["Navigate to /projects"]) --> RoleCheck{"Role is Admin or Manager?"}
    RoleCheck -- "No (Member)" --> Hidden["Create button hidden; API returns 403"]
    RoleCheck -- "Yes" --> ClickNew["Click New Project"]
    ClickNew --> FillForm["Enter name, description, status, due date"]
    FillForm --> ClientVal{"Client validation valid?"}
    ClientVal -- "No" --> FieldErr["Display inline errors"]
    FieldErr --> FillForm
    ClientVal -- "Yes" --> PostProj["POST /api/projects"]
    PostProj --> ServerVal{"Server validates & authorizes"}
    ServerVal -- "400 / 403" --> ShowErr["Show API error alert"]
    ShowErr --> FillForm
    ServerVal -- "201 Created" --> UpdateUI["Set owner = current user & refresh list"]
    UpdateUI --> Done(["Show new project / open Project Details"])
```

---

## 4. User Flow: Assign Task (Admin / Manager)

```mermaid
flowchart TD
    Start(["Open Project Details or Task List"]) --> ClickCreate["Click Create or Edit Task"]
    ClickCreate --> AuthCheck{"Admin or Project Owner?"}
    AuthCheck -- "No" --> Denied["Action blocked (403 Forbidden)"]
    AuthCheck -- "Yes" --> LoadMembers["Load project members for assignee dropdown"]
    LoadMembers --> FillTask["Enter title, description, priority, status, due date & select assignee"]
    FillTask --> Submit["POST /api/tasks or PATCH /api/tasks/:id"]
    Submit --> ServerCheck{"Project ownership & payload valid?"}
    ServerCheck -- "400 / 403 / 404" --> ShowErr["Show error feedback"]
    ShowErr --> FillTask
    ServerCheck -- "200 / 201" --> Refresh["Update task list & assignee view"]
    Refresh --> Done(["Task assigned successfully"])
```

---

## 5. User Flow: Update Task Status

```mermaid
flowchart TD
    Start(["Open Task List or Project Details"]) --> SelectTask["Select new status (todo / in-progress / completed)"]
    SelectTask --> SendReq["PATCH /api/tasks/:id/status"]
    SendReq --> VerifyJWT{"Authenticated & active?"}
    VerifyJWT -- "No (401)" --> RedirectLogin(["Redirect to /login"])
    VerifyJWT -- "Yes" --> PermCheck{"Admin, Project Owner, OR Task Assignee?"}
    PermCheck -- "No (403)" --> RevertErr["Revert UI value & show 403 error"]
    PermCheck -- "Yes" --> StatusValid{"Valid status enum?"}
    StatusValid -- "No (400)" --> RevertErr
    StatusValid -- "Yes" --> SaveDB["Persist updated status in MongoDB"]
    SaveDB --> UpdateUI(["Update badge & dashboard counts"])
```

---

## 6. User Flow: View Dashboard

```mermaid
flowchart TD
    Start(["Navigate to /dashboard"]) --> AuthCheck{"Valid JWT in session?"}
    AuthCheck -- "No" --> Login(["Redirect to /login"])
    AuthCheck -- "Yes" --> Fetch["GET /api/dashboard"]
    Fetch --> RoleScope{"Determine user role"}
    RoleScope -- "Admin" --> AllData["Aggregate all users, projects & tasks"]
    RoleScope -- "Manager" --> OwnData["Aggregate owned projects & their tasks"]
    RoleScope -- "Member" --> AssignedData["Aggregate member projects & assigned tasks"]
    AllData --> Render["Render summary cards, status breakdown & recent items"]
    OwnData --> Render
    AssignedData --> Render
    Render --> Ready(["User navigates to Projects, Tasks, or Admin Users"])
```
