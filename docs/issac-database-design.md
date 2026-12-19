# MediNexus Tasks — Database Design Specification

**Contributor:** Issac  
**Area:** Database selection, schema and entity relationships  
**Project:** MediNexus Tasks

## 1. Purpose

This document explains the database design used by MediNexus Tasks, including the database technology, entities, attributes, keys and relationships.

## 2. Database technology

The application uses **Supabase PostgreSQL**. PostgreSQL is a relational database management system. A relational model is suitable because users, task lists and tasks have clear relationships and require constraints to maintain data integrity.

Supabase also provides authentication and Row Level Security (RLS), which the application uses alongside PostgreSQL.

## 3. Main entities

### 3.1 Profiles
Stores application profile information associated with an authenticated user.

| Attribute | Type | Purpose |
|---|---|---|
| id | UUID | Primary key; references `auth.users.id` |
| display_name | TEXT | User's display name |
| created_at | TIMESTAMPTZ | Profile creation time |

### 3.2 Task Lists
Stores the lists created by each user.

| Attribute | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Owner; references `auth.users.id` |
| name | TEXT | List name |
| created_at | TIMESTAMPTZ | Creation time |

A unique constraint on `(id, user_id)` supports the composite relationship from tasks.

### 3.3 Tasks
Stores the individual tasks.

| Attribute | Type | Purpose |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Owner; references `auth.users.id` |
| list_id | UUID | Parent list |
| title | TEXT | Task title |
| description | TEXT | Optional description |
| category | TEXT | Task category |
| priority | TEXT | Low, Medium or High |
| is_completed | BOOLEAN | Completion status |
| created_at | TIMESTAMPTZ | Creation time |
| updated_at | TIMESTAMPTZ | Last update timestamp field |

The priority field has a check constraint restricting values to `Low`, `Medium` or `High`. The composite foreign key `(list_id, user_id)` references `(id, user_id)` in `task_lists`, ensuring that the task's list belongs to the same user.

## 4. Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--o{ TASK_LISTS : owns
    AUTH_USERS ||--o{ TASKS : owns
    TASK_LISTS ||--o{ TASKS : contains

    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK,FK
        text display_name
        timestamptz created_at
    }
    TASK_LISTS {
        uuid id PK
        uuid user_id FK
        text name
        timestamptz created_at
    }
    TASKS {
        uuid id PK
        uuid user_id FK
        uuid list_id FK
        text title
        text description
        text category
        text priority
        boolean is_completed
        timestamptz created_at
        timestamptz updated_at
    }
```

`auth.users` is managed by Supabase Auth; it is shown to explain the foreign-key relationships.

## 5. Relationships

- One authenticated user has one profile.
- One user can own multiple task lists.
- One user can own multiple tasks.
- One task list can contain multiple tasks.
- Each task belongs to one task list and one user.
- Deleting a user's account cascades to that user's profile, lists and tasks through the configured foreign keys.
- Deleting a list cascades to tasks still associated with that list at database level. The application currently moves a list's tasks to another list before deleting the list.

## 6. Data integrity and access control

The schema uses UUID identifiers, primary keys, foreign keys, a priority check constraint and indexes on `task_lists.user_id`, `tasks.user_id` and `tasks.list_id`.

Row Level Security is enabled on `profiles`, `task_lists` and `tasks`. Policies restrict authenticated users to rows where the relevant user ID matches `auth.uid()`. The application-level two-account test showed separate dashboards. A dedicated database-level RLS verification should still be performed and recorded separately.

## 7. New-user setup

A database trigger runs when a new authentication user is created. It creates a profile and a default `My Tasks` list. A backfill statement was also run for existing users who did not yet have a default list.

## 8. Conclusion

The relational schema supports user profiles, task lists and tasks while maintaining ownership relationships. The combination of foreign keys, constraints, indexes and RLS provides the foundation for persistent multi-user task management.
