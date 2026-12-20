# Entity-Relationship Diagram (MongoDB)

Referenced data model for `User`, `Project`, and `Task` collections managed via Mongoose.

---

## 1. ER Diagram

```mermaid
erDiagram
    USER ||--o{ PROJECT : "owns (owner)"
    USER }o--o{ PROJECT : "participates in (members)"
    PROJECT ||--o{ TASK : "contains (project)"
    USER |o--o{ TASK : "assigned to (assignee)"
    USER ||--o{ TASK : "created by (createdBy)"

    USER {
        ObjectId _id PK
        string name "required"
        string email UK "required, unique, lowercase"
        string passwordHash "required, excluded from responses"
        string role "enum: admin | manager | member (default: member)"
        boolean isActive "default: true"
        date createdAt "timestamp"
        date updatedAt "timestamp"
    }

    PROJECT {
        ObjectId _id PK
        string name "required"
        string description "optional"
        string status "enum: active | on-hold | completed (default: active)"
        ObjectId owner FK "ref: User (required)"
        ObjectIdArray members FK "ref: User[]"
        date dueDate "optional"
        date createdAt "timestamp"
        date updatedAt "timestamp"
    }

    TASK {
        ObjectId _id PK
        string title "required"
        string description "optional"
        ObjectId project FK "ref: Project (required)"
        ObjectId assignee FK "ref: User (optional)"
        ObjectId createdBy FK "ref: User (required)"
        string status "enum: todo | in-progress | completed (default: todo)"
        string priority "enum: low | medium | high (default: medium)"
        date dueDate "optional"
        date createdAt "timestamp"
        date updatedAt "timestamp"
    }
```

---

## 2. Relationship Notes

| Relationship | Cardinality | Reference Field | Rule |
| --- | --- | --- | --- |
| **User → Project (Owner)** | `1 : N` | `Project.owner` | Every project has exactly one owner (Admin or Manager). |
| **User ↔ Project (Members)** | `M : N` | `Project.members[]` | Stores ObjectId references to users participating in the project. |
| **Project → Task** | `1 : N` | `Task.project` | Every task belongs to one project. Deleting a project cascade-deletes its tasks. |
| **User → Task (Assignee)** | `0..1 : N` | `Task.assignee` | A task may be unassigned or assigned to one user (typically a project member). |
| **User → Task (Creator)** | `1 : N` | `Task.createdBy` | Tracks the Admin or Manager who created the task. |

---

## 3. Database Indexes

| Collection | Field(s) | Type | Purpose |
| --- | --- | --- | --- |
| `users` | `email` | Unique ascending | Fast login lookup and duplicate-email prevention (`409 Conflict`). |
| `tasks` | `project` | Ascending | Fast listing of tasks inside a project. |
| `tasks` | `assignee` | Ascending | Fast retrieval of a Team Member's assigned tasks. |
| `tasks` | `status` | Ascending | Efficient filtering and dashboard status aggregations. |
