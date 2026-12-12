# FlowForge

**Full-stack project management and team collaboration platform**

![Java](https://img.shields.io/badge/Java-25-ED8B00) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-Backend-6DB33F) ![React](https://img.shields.io/badge/React-Frontend-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1) ![Docker](https://img.shields.io/badge/Docker-2496ED)

**[Explore the live application](https://flow-forge-snowy.vercel.app/)** · [Backend health](https://flowforge-jwgt.onrender.com/actuator/health) · [Architecture documentation](docs/architecture.md)


FlowForge is a workspace-based project management app. Teams create projects, manage a shared Kanban board, assign work, and track deadlines and completion from a live dashboard.

![Workspace dashboard showing real task and project data from the test workspace](docs/screenshots/dashboard.png)

## Explore the live demo

1. Open the [live website](https://flow-forge-snowy.vercel.app/).
2. Register your own account and sign in.
3. From Dashboard, open a private demo workspace or create your own workspace.
4. Explore projects, the Kanban board, analytics and calendar.

The Render free instance may take 50 seconds or longer to wake after inactivity. Do not enter sensitive personal or business data into the demo.

## What you can do

Open **Dashboard** to use the welcome guide or launch a clearly labelled, private demo workspace. Sample projects, tasks, and checklists are created only when you opt in.

- Create a workspace, invite teammates with one-time codes, and assign scoped roles.
- Manage projects with deadlines, priorities, ownership, collaborators, filters, and pagination.
- Drag tasks between board columns, keep their order across reloads, assign teammates, and add checklists and comments.
- Follow project progress, task throughput, deadlines, activity, and notifications. Search across your workspaces from the header.
- Update your profile, change your password, and switch themes.

## Application screenshots

### Kanban task board

![Kanban task board](docs/screenshots/kanban.png)

### Mobile experience

<img src="docs/screenshots/mobile-kanban.png" alt="Mobile Kanban board" width="320">

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Java 25, Spring Boot, Spring Security, REST APIs |
| Authentication | JWT |
| Database | PostgreSQL, Flyway |
| Deployment | Docker, Vercel, Render, Neon |
| Testing and CI | Maven, frontend tests, Playwright, GitHub Actions |

## System architecture

```mermaid
flowchart TD
    U[Browser] --> F[React frontend - Vercel]
    F <-->|HTTPS REST API / JWT| B[Spring Boot backend - Render]
    B <-->|JDBC| D[(PostgreSQL - Neon)]
```

See the [architecture and data model](docs/architecture.md) and [API documentation](docs/api.md) for implementation details.

## Cloud deployment

| Service | Purpose |
| --- | --- |
| Vercel | [Frontend application](https://flow-forge-snowy.vercel.app/) |
| Render | [Backend health endpoint](https://flowforge-jwgt.onrender.com/actuator/health) |
| Neon | Managed PostgreSQL database |
| GitHub | Source control and automated checks |

Database credentials and JWT signing keys belong only in backend environment configuration, never in frontend variables or source control. See the [deployment guide](docs/deployment.md).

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

## Author

**Abinaya M** — [GitHub](https://github.com/abinaya0207) · [LinkedIn](https://www.linkedin.com/in/abinayamohan02/)
