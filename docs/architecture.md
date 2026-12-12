# Architecture and data model

```mermaid
flowchart LR
    Browser["React, TypeScript, TanStack Query"] -->|"REST + authenticated events"| Gateway["Caddy HTTPS gateway"]
    Gateway --> API["Spring Boot API"]
    API -->|"JWT validation, tenant policy"| Domain["Auth, workspaces, projects, tasks, reporting"]
    Domain -->|"JPA, JdbcClient, transactions"| DB[("PostgreSQL")]
    Flyway -->|"Additive migrations"| DB
```

In development the Vite frontend calls the backend directly. In the container deployment, Caddy serves the frontend and proxies the API over the private application network.

JWTs identify the user and carry an expiry and credential version. The filter loads the current enabled account and checks revocation on every protected request. Workspace membership and project permissions are evaluated server-side. Active workspace members can read projects in their workspace. Owners and managers administer projects, and explicit collaborators gain task editing access within that project. Browser query data belongs to the signed-in user and the relevant workspace.

An opt-in demo is provisioned in a single transaction under the signed-in account. A per-owner uniqueness constraint and account row lock make repeat requests return the existing demo. Invitations are disabled for demo workspaces. Project cards use two batched queries for active-task totals and active project participants after the project page has passed tenant authorization.

For public hosting, Vercel serves the React build, and the browser connects directly to the Render API over HTTPS. Production CORS requires exact HTTPS origins. The Render API uses a direct, certificate- and hostname-verified TLS connection to Neon. GitHub Actions verifies the applications before promotion. See the [public hosting runbook](cloud-deployment-plan.md).

Projects use JPA and an optimistic version field. Board mutations lock the project row and compare the task version before applying a persistent order. Tasks, comments, checklists, invitation acceptance, and activity writes use database transactions. Archiving preserves records and removes them from active views. Composite foreign keys prevent tasks and collaborators from linking records across workspaces.

Charts and deadline views query persisted data. Dashboard progress is completed active tasks divided by total active tasks for a project. Throughput counts task events by UTC day, so reopening and completing work again produces another completion event. Notification reads are stored per user and event. The event stream sends a small workspace-change signal and the browser refreshes authorized queries. A periodic feed refresh covers disconnected clients.

```mermaid
erDiagram
    USERS ||--o| DEMO_WORKSPACES : owns
    WORKSPACES ||--o| DEMO_WORKSPACES : identifies
    USERS ||--o{ WORKSPACE_MEMBERS : joins
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : contains
    WORKSPACES ||--o{ WORKSPACE_INVITATIONS : issues
    WORKSPACES ||--o{ PROJECTS : owns
    WORKSPACE_MEMBERS ||--o{ PROJECTS : owns
    WORKSPACE_MEMBERS ||--o{ PROJECT_COLLABORATORS : collaborates
    PROJECTS ||--o{ PROJECT_COLLABORATORS : grants
    PROJECTS ||--o{ TASKS : contains
    TASKS ||--o{ TASK_CHECKLIST : tracks
    TASKS ||--o{ TASK_COMMENTS : discusses
    WORKSPACES ||--o{ ACTIVITY_EVENTS : records
    TASKS ||--o{ ACTIVITY_EVENTS : generates
    ACTIVITY_EVENTS ||--o{ NOTIFICATION_READS : marked
    USERS ||--o{ NOTIFICATION_READS : reads
```

## Interview walkthrough

1. Create two accounts and a workspace. Invite the second account as a member with a one-time code.
2. Create a project, assign a task, and rearrange the board. Show the teammate's board update and then refresh to prove the order is persistent.
3. Add a checklist item and a comment. Complete a task and compare the resulting dashboard totals, activity, and notification state.
4. Explain how workspace authorization, composite foreign keys, and test coverage protect tenant boundaries. Explain how a lock serializes ordering changes and how the task version detects stale updates.
5. Explain the distinction between explicit logout, password-change invalidation, expiry, and the offline logout case. Show the gateway, environment configuration, and test reports.
