# FlowForge release review

Reference checkpoint: `7cb404a`. This release review covers the local changes prepared after that commit. The [project report](project-report.md) contains the complete stack, feature inventory, manual verification steps, and startup commands.

## Release changes

- Simplified the sign-in and registration layout, removed garbled footer copy, and retained FlowForge's navy and indigo styling.
- Added accessible project and task archive dialogs, project save and archive notifications, better dark-theme notices, keyboard focus styling, and Escape handling for mobile navigation.
- Added backend health gating in Compose so the gateway waits for the API health endpoint rather than starting when the backend container is merely running.
- Added a [student hosting plan](cloud-deployment-plan.md), [portfolio material](portfolio.md), and [38 technical interview questions and answers](interview-preparation.md).

## Verification

| Check | Result |
| --- | --- |
| Backend package and tests | Maven verification passed with 11 tests. A fresh loopback PostgreSQL instance applied Flyway migrations V1 through V7, and the packaged API returned health status UP. |
| Frontend | ESLint, four Node regression tests, and the Vite production build passed. The build runs the TypeScript compiler. |
| Browser | Two Playwright workflows passed in headless Edge. They cover registration, login, expiry, logout, project and workspace flows, live collaboration, board moves, comments, checklists, reporting, tablet sizing, mobile navigation and Escape handling, archive-dialog focus, and theme controls. |
| Dependency review | npm audit reported zero vulnerabilities. The OSV batch review returned no matches for 109 resolved Maven runtime coordinates. Advisory coverage is limited to those sources and scopes. |
| Configuration | Standalone Compose and Caddy validators passed. Actionlint accepted the GitHub Actions workflow locally. The previous checkpoint's local HTTPS smoke tested a trusted test CA, redirect, proxy, response headers, and auth throttling. |

Testing used isolated databases and synthetic accounts. Local URLs are `http://localhost:5173` for the browser and `http://localhost:8080/actuator/health` for API health. Start Java, PostgreSQL, and the frontend using the [Windows setup instructions](project-report.md#start-flowforge-locally-on-windows).

## Release boundaries

Docker Engine is unavailable in this Windows environment. Image builds and full Compose startup remain pending on a Docker-enabled machine. Hosted CI requires a repository push. The Render template and Neon plan are deployment preparation. Provider registration, resource creation, expenditure, and public deployment await approval.

Offline sign-out can leave a token valid until expiry because the backend must receive a revocation request. Invitations are shared directly by the inviter. Projects use workspace-wide read access. Broader browser, accessibility, and production load verification remain follow-up work.
