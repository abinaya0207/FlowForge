# FlowForge

FlowForge is a workspace-based project management app. Teams create projects, manage a shared Kanban board, assign work, and track deadlines and completion from a live dashboard.

![Workspace dashboard showing real task and project data from the test workspace](docs/screenshots/dashboard.png)

## What you can do

Open **Dashboard** to use the welcome guide or launch a clearly labelled, private demo workspace. Sample projects, tasks, and checklists are created only when you opt in.

- Create a workspace, invite teammates with one-time codes, and assign scoped roles.
- Manage projects with deadlines, priorities, ownership, collaborators, filters, and pagination.
- Drag tasks between board columns, keep their order across reloads, assign teammates, and add checklists and comments.
- Follow project progress, task throughput, deadlines, activity, and notifications. Search across your workspaces from the header.
- Update your profile, change your password, and switch themes.

## Run locally

Install Java 25, Node.js 26, and PostgreSQL. Create a dedicated PostgreSQL database and login for FlowForge. Give the login access to its database and permission to create the application's schema objects.

From PowerShell, set the following in the terminal that will start the backend. Supply the database password and JWT signing key privately in your shell or IDE launch configuration.

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/flowforge_db'
$env:DB_USERNAME = 'flowforge_user'
Set-Location backend
.\mvnw.cmd spring-boot:run
```

`DB_PASSWORD` and `JWT_SECRET` are required. The JWT key is Base64-encoded and must decode to at least 32 random bytes. Flyway applies the additive migrations when the backend starts. In a separate terminal, start the frontend from the repository root.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:5173`. Register a local demo account, open **Teams**, and create a workspace. Add a project and tasks to populate the dashboard. Register a second account to demonstrate invitation acceptance, permissions, and notifications. Share one-time invitation codes privately with their intended recipients.

## Verify

- Backend, against a separate PostgreSQL test database: `.\mvnw.cmd verify` from `backend`.
- Frontend: `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` from `frontend`.
- Browser: start the backend against a separate test database, set `FLOWFORGE_E2E_API=http://localhost:8080`, install a Playwright browser with `npx playwright install chromium`, and run `npm.cmd run test:e2e` from `frontend`. On Windows, set `PLAYWRIGHT_CHANNEL=msedge` to use an installed Edge browser. The suite writes fixture accounts and workspace data to that backend.

## Project documentation

- [Architecture, data model, and interview walkthrough](docs/architecture.md)
- [REST API and event stream](docs/api.md)
- [Deployment, configuration, and security](docs/deployment.md)
- [Final project report and manual test guide](docs/project-report.md)
- [Professional UI and QA review](docs/premium-qa.md)
- [Release verification](docs/release-review.md)
- [Public deployment runbook for GitHub, Vercel, Render, and Neon](docs/cloud-deployment-plan.md) and [deployment verification results](docs/deployment-verification.md)
- [Portfolio material](docs/portfolio.md) and [technical interview preparation](docs/interview-preparation.md)
- [Development checklist and verification](docs/development-progress.md)
- [Kanban screenshot](docs/screenshots/kanban.png) and [mobile screenshot](docs/screenshots/mobile-kanban.png)
