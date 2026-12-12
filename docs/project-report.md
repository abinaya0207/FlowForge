# FlowForge final project report

FlowForge is a multi-workspace project management application with a React frontend, a Spring Boot API, and PostgreSQL persistence. The locally verified release covers the implementation roadmap through portfolio preparation. Container runtime verification, hosted CI, and deployment are tracked separately.

## Implemented features

| Area | Delivered |
| --- | --- |
| Authentication | Registration and login, validated forms and password feedback, BCrypt hashes, JWT bearer sessions, protected routes, current-user lookup, session persistence until expiry, expiry notices, unauthorized-response handling, and online or local sign-out. |
| Workspaces and teams | Create, select, and rename workspaces. Issue and revoke invitation codes, accept a code with the intended account, manage owner, manager, and member permissions, and deactivate or restore workspace membership. |
| Projects | Create, view, edit, and archive projects. Set names, descriptions, due dates, statuses, and priorities. Search, filter, sort, paginate, and manage project collaborators. |
| Tasks | Create, view, edit, and archive tasks, assign teammates, set priorities and deadlines, move tasks between Kanban columns, and persist ordering. Add and complete checklist subtasks, post comments, and inspect task activity. |
| Dashboard and analytics | Database-backed project, task, and member totals, project completion percentages, task distribution, and throughput by UTC day, with 7-, 30-, and 90-day analytics views. |
| Calendar and search | Month grid on desktop, deadline agenda on mobile, and global search over projects and tasks in active workspaces. Results link to project and task views. |
| Live collaboration | Authenticated server-sent events refresh workspace queries. The activity feed and teammate notifications use persisted events, with read state stored per user. |
| Account and interface | Edit display name, change password, and switch between persistent light and dark themes. Responsive navigation, keyboard task status controls, loading skeletons, error recovery, validation, and toast feedback. The navy sidebar, indigo accents, and dashboard layout were retained. |
| Engineering and portfolio | Flyway migrations, workspace and resource access checks, database indexes, route splitting, automated checks, container configuration, CI workflow, documentation, and browser-captured dashboard and Kanban screenshots. |

## Technology stack

| Layer | Technologies |
| --- | --- |
| Web application | React 19, TypeScript 6, React Router DOM 7, Vite 8, Tailwind CSS 4, and Lucide React. |
| Web data and interaction | TanStack Query 5, Zustand 5, Axios, DnD Kit, Recharts, and Sonner. The package also declares React Hook Form, its resolvers, Zod, date-fns, clsx, tailwind-merge, and DnD Kit sortable and utilities. |
| API | Java 25, Spring Boot 4.2.0, Spring MVC, Spring Security, Jakarta Bean Validation, Spring Boot Actuator, Jackson, JJWT 0.13.0, and BCrypt. Live workspace events use Spring MVC SSE. |
| Database | PostgreSQL 18, PostgreSQL JDBC, Spring Data JPA and Hibernate, Spring JdbcClient, HikariCP, and Flyway migrations V1 through V7. |
| Build and verification | Node.js 26, npm and its lockfile, ESLint, TypeScript compiler, Node test runner, Playwright with headless Microsoft Edge locally, Maven Wrapper 3.10.2, JUnit Jupiter, Mockito, Spring Test, and MockMvc. |
| Delivery | Docker, Docker Compose, Caddy HTTPS reverse proxy, and GitHub Actions. |

Exact frontend dependency versions are in [package-lock.json](../frontend/package-lock.json). Backend dependencies are declared in [pom.xml](../backend/pom.xml). The [architecture and ER diagrams](architecture.md) and [API reference](api.md) describe the boundaries and endpoints.

## Verification results

| Check | Verified result |
| --- | --- |
| Frontend lint and production build | `npm.cmd run lint` and `npm.cmd run build` passed. The build emitted route chunks for the dashboard, tasks, and analytics. |
| Frontend regression suite | `npm.cmd test` passed **4 of 4** tests covering the persisted deadline, a local expiry before a protected request, authenticated `401` handling, public login `401` and protected `403` behavior, and protection from a stale `401` arriving after a fresh login. |
| Backend suite and packaging | Maven verification packaged the executable JAR. The final test suite passed **11 of 11** tests, comprising 6 auth HTTP tests, 1 context test, and 4 application integration tests. Coverage includes status responses, workspace isolation, invitation replay, collaborator permissions, version conflicts, persistent board order, archived record retention, comments and checklists, analytics, search, notifications, account changes, token revocation, and rate limits. |
| Database migrations | A fresh isolated PostgreSQL 18.7 database applied all **7 migrations** through V7. |
| Browser workflows | Playwright passed **2 of 2** Edge workflows. The auth workflow covered registration, login, reload, expiry, unauthorized-session recovery, and server logout. The collaboration workflow covered workspace and project creation, invitation acceptance, task assignment, drag-and-drop, a second user's live board refresh, comments, checklist completion, reporting, calendar, search, notification reads, and mobile navigation and theme controls. |
| HTTPS and deployment configuration | The Caddyfile and Compose schema validated. Local TLS smoke tests passed certificate validation with the isolated local CA, HTTP-to-HTTPS redirect, SPA fallback, security headers, API proxying, and a throttled `429` with `Retry-After`. |
| Repository review | The checkpoint scope was reviewed for credential markers, secret-file paths, and generated files. The three screenshots are intentional deliverables. |

Backend and browser tests used isolated databases. Existing FlowForge records were left untouched. The local automated evidence is in the ignored build directories `backend/target/surefire-reports` and `frontend/test-results` where available. See the [dashboard screenshot](screenshots/dashboard.png), [desktop board](screenshots/kanban.png), and [mobile board](screenshots/mobile-kanban.png).

## Security improvements

- The API validates the JWT signature, issuer, deadline, and current account state. The frontend uses the server-issued deadline and handles timer expiry, browser resume, and authenticated `401` responses consistently.
- Online sign-out revokes its token by storing a fingerprint until expiry. Password changes increment an account credential version and invalidate older tokens across sessions. Spring's generated default account is disabled.
- BCrypt password handling enforces the byte limit. Login responses use generic credential failures and run a password check for unknown accounts as well. PostgreSQL-backed login and registration limits share state across API processes.
- Spring Security and service checks enforce active workspace membership and role permissions. Composite foreign keys protect task and collaborator references across tenants. Version checks protect against stale project and task changes.
- Invitation codes are generated with a secure random source, stored as hashes, scoped to the intended email, and usable once before expiry.
- Caddy routes API traffic over HTTPS, supplies security headers and a content security policy, and controls forwarding of client addresses. Container secrets are mounted from files external to the repository. Local secrets, keys, keystores, and generated output are ignored. [Deployment and security guide](deployment.md)

## Known limitations and pending verification

- The Docker image builds and running Compose stack need a Docker-enabled machine. The Compose schema and local Caddy gateway have passed. A hosted GitHub Actions run requires an approved push. A public deployment requires separate approval and environment-specific DNS, certificate, backup, and restore checks.
- The app uses browser session storage and has no token refresh workflow. Offline logout clears the browser immediately, but server revocation requires connectivity. A previously issued token can remain valid until expiry or account-wide invalidation.
- Workspace members can read projects in their workspace. Explicit collaborators receive task editing permission within the project. Project visibility is workspace-wide.
- Owners and managers share invitation codes directly with the intended recipients. The app does not run an email delivery service.
- Local browser automation verified Edge and a mobile layout through a narrow viewport. Broader browser and public-load verification remain pending.

## Start FlowForge locally on Windows

Use two PowerShell terminals opened at the repository root. Install Java 25, Node.js 26 with npm, and PostgreSQL 18. Confirm PostgreSQL is running. The Maven Wrapper downloads Maven and dependencies as needed on the first run.

For a fresh local database, open `psql` as the local PostgreSQL administrator. If `psql.exe` is outside your PATH, use the installed executable, typically `C:\Program Files\PostgreSQL\18\bin\psql.exe`.

```powershell
psql -U postgres -h localhost -p 5432
```

In the PostgreSQL console, run the following once for new names. The password prompt avoids putting the credential in command text. If the role and database already exist, use the configured values for that database.

```sql
CREATE ROLE flowforge_user LOGIN;
\password flowforge_user
CREATE DATABASE flowforge_db OWNER flowforge_user;
\q
```

### Terminal 1, backend

```powershell
Set-Location .\backend

$env:DB_URL = 'jdbc:postgresql://localhost:5432/flowforge_db'
$env:DB_USERNAME = 'flowforge_user'
$flowforgeDbPassword = Read-Host 'Enter the FlowForge database password' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $flowforgeDbPassword).Password

$flowforgeKeyBytes = New-Object byte[] 32
$flowforgeRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $flowforgeRng.GetBytes($flowforgeKeyBytes) } finally { $flowforgeRng.Dispose() }
$env:JWT_SECRET = [Convert]::ToBase64String($flowforgeKeyBytes)

.\mvnw.cmd spring-boot:run
```

Flyway applies pending migrations when the backend starts. Check `http://localhost:8080/actuator/health` for status `UP`. The example generates a local signing key for the terminal session. To keep tokens valid across backend restarts in different terminals, source the same private `JWT_SECRET` from your local secret storage or IDE configuration.

### Terminal 2, frontend

```powershell
Set-Location .\frontend
$env:VITE_API_URL = 'http://localhost:8080'
npm.cmd ci
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Open `http://localhost:5173`. If either default port is occupied, free it or configure the backend address, frontend API URL, and CORS origin together. Press Ctrl+C in each terminal to stop the app. This leaves the database and its contents in place.

## Redesigned workspace verification

Open **Dashboard** in a newly registered account to see the welcome guide. Choose **Open private demo workspace** to seed a private example, or choose **Create a workspace** to start empty. From **Projects**, compare task counts, progress, and participant initials with the board. From **Dashboard**, follow an upcoming deadline into the task or project. In a regular workspace, re-invite a current member and check that the UI names the membership conflict. Reopen the demo from **Teams** to verify that it reuses the same workspace.

## Manual feature test guide

Use a separate local test database for disposable accounts and fixture data. Start the app with that database's URL, open a normal browser window for **Owner**, a private window or a second profile for **Member**, and a third browser context for **Outsider**. Register three different local email addresses and use private test passwords. Browser sessions store their tokens independently.

| Test | Steps and expected results |
| --- | --- |
| Registration, login, and protected routes | In a signed-out window, open `/projects` and verify redirection to `/login`. Register Owner with a valid email and password, try the same email again to check the duplicate message, and try an incorrect password. Sign in successfully, open the profile menu, and reload. The dashboard and profile should remain accessible until logout or expiry. |
| Workspace selection and rename | As Owner, open **Teams** and create two workspaces. Rename the first from its Teams panel. Switch using the workspace selector and confirm the second starts with its own projects and data. Switch back to the first workspace for the remaining tests. |
| Invitations and roles | As Owner, create an invitation for Member's email and copy the one-time code. Try it as Outsider, then accept it as Member. The first attempt should fail and the intended account should join. Reusing the accepted code should fail. Create a separate invitation and revoke it before use. Promote Member to Manager temporarily, confirm the project creation controls are available, and return the account to Member. Deactivate Member, reload the member window to confirm access is lost, then restore membership for later tests. |
| Projects and collaborators | As Owner, create several projects with varied statuses, deadlines, and priorities. Edit a name or deadline, try a text search, use both filters, and change sort order. Create at least 13 projects to exercise **Previous** and **Next** on the 12-item project page. Add Member under a project's **Collaborators** and confirm Member can edit an otherwise unassigned task in that project. Remove collaborator access and verify the task editing control is removed after reloading. Archive a disposable project and confirm it leaves the active list. |
| Task assignment and Kanban | Open a project's board. Create two tasks, set dates and priorities, and assign one to Member. Edit a task, drag it to another column, and drag one card ahead of another. Reload and confirm state and order persist. Try the status dropdown as a keyboard-friendly control. Archive a disposable task and confirm it leaves the board. |
| Checklist, comments, and activity | Open a task, add a checklist item, check it, and post a comment. Reload the task and verify the item, completed state, comment, and latest activity are still visible. |
| Live updates and notifications | Open the same board as Owner and Member. Create, move, or comment on a task as Owner. Member should see the board update without a manual reload. In Member's **Notifications**, mark one event as read and then mark all as read. Reload and confirm the read state was retained. |
| Dashboard, analytics, and calendar | Mark a task Done and check the dashboard totals, distribution, project completion percentage, and activity feed. In **Analytics**, switch between 7, 30, and 90 days. In **Calendar**, find a project or task whose deadline falls in the displayed month, check the month navigation, and open the deadline entry. |
| Global search and access isolation | Search from the header using a known project name and task title. Follow a result. In Outsider's window, repeat the search and check that shared workspace data is absent. If you also inspect the protected API, a request for that workspace using the outsider account should return `404`. |
| Account settings and theme | Change the display name and confirm the header updates. Switch theme, reload, and confirm the choice persists. Resize to mobile width and verify the navigation toggle and board layout. Sign in with Owner in two browser sessions, change the password from one session, and then use the protected API or reload in the other. Older sessions should be rejected, and the new password should work. |
| Automatic expiry and unauthorized response | In a disposable backend run, set `$env:JWT_EXPIRATION_MS = '15000'` before starting it. Sign in, wait past the deadline, and confirm the login screen shows the expiry notice. Repeat by leaving the app unfocused and returning after expiry. With a test account signed in, invalidate its session from the other browser through a password change and reload the first tab to verify recovery from a server `401`. Stop the test backend and restore the default by running `Remove-Item Env:JWT_EXPIRATION_MS -ErrorAction SilentlyContinue` before restarting. |
| Logout and rate limiting | Sign out from the profile menu and confirm a protected route redirects to login. For an isolated rate-limit test, set `$env:AUTH_ACCOUNT_PER_MINUTE = '2'` before restarting the backend. Submit three valid-format login attempts with the same test email and wrong password within one minute. The third should display the throttling message, and the browser Network panel should show `429` with `Retry-After`. Restore the default by running `Remove-Item Env:AUTH_ACCOUNT_PER_MINUTE -ErrorAction SilentlyContinue` before restarting. |

To rerun automation, use `.\mvnw.cmd verify` from `backend` with a separate test database. From `frontend`, run `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build`. To run the browser workflows against the isolated backend, set `$env:FLOWFORGE_E2E_API = 'http://localhost:8080'` and `$env:PLAYWRIGHT_CHANNEL = 'msedge'`, then run `npm.cmd run test:e2e` with the backend started and port 5173 free. If Edge is unavailable, run `npx.cmd playwright install chromium` and omit `PLAYWRIGHT_CHANNEL`.

## Git checkpoint details

| Scope | Branch | Commit |
| --- | --- | --- |
| Phase 1 authentication | `main` | `7fea22c` · `Complete Phase 1 authentication and verification` |
| Phases 2–7 and this report | `main` | `Complete FlowForge Phases 2–7 and project report` |

The second commit includes the application, tests, delivery configuration, report, checklist, and three intentional screenshots. Its exact hash is available from the repository root.

```powershell
git log -1 --format="%H %s" -- docs/project-report.md
```

This is a local checkpoint. Any GitHub push or deployment requires separate approval. See the [development checklist](development-progress.md) for pending release verification.
