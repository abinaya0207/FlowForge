# FlowForge portfolio material

## Overview

FlowForge is a workspace-based project management app for small teams. It centralizes project plans, assignments, deadlines, and discussions so team members can see who owns the next action and what is ready for review.

## Objectives and features

- Keep owners, managers, and members inside the workspaces they are authorized to use.
- Plan projects with ownership, collaborators, priorities, due dates, statuses, search, filters, sorting, and pagination.
- Manage assigned tasks on a persistent Kanban board. Attach checklist items and comments and review activity.
- Use an operational dashboard with project progress, task distribution, throughput, deadline calendar, global search, and read-state notifications.
- Invite teammates with one-time codes and manage account profile, password, sessions, and light or dark theme.

React, TypeScript, Tailwind CSS, TanStack Query, Zustand, Axios, DnD Kit, and Recharts power the browser. Spring Boot, Spring MVC, Spring Security, JPA, JdbcClient, Flyway, PostgreSQL, and Maven power the API. Playwright and JUnit verify workflows. Caddy and Compose supply a production configuration. See the [complete stack and reports](project-report.md) and [architecture and ER model](architecture.md).

## Recruiter highlights

- Designed a guided welcome screen and a private, opt-in demo recruiters can explore without accessing anyone else's workspace.
- Built project cards from batched task counts and real participant initials, and connected the dashboard to upcoming deadlines.
- Enforced tenant access at the API and used database constraints to protect workspace relationships.
- Implemented persistent drag-and-drop ordering with transaction locks and stale-version checks.
- Connected live workspace events to query invalidation and built charts from PostgreSQL data.
- Added signed sessions, server-side logout revocation, account-wide invalidation after password changes, and shared auth rate limits.
- Verified multi-user workflows with Playwright and real PostgreSQL integration tests. See the [release verification record](release-review.md) for results and environment limits.

## Resume entry

Built FlowForge, a multi-tenant project management application using React, Spring Boot, and PostgreSQL. Implemented role-based workspace access, persistent Kanban ordering, live collaboration, and database-backed analytics. Added automated browser and PostgreSQL integration tests, Docker configuration, and a CI workflow.

## LinkedIn description

I built FlowForge to explore how a project-management workflow works across the UI, API, and database. It supports role-based workspaces, a persistent Kanban board, and live dashboards and notifications. Two parts I can explain in depth are how project-row locks protect board ordering and how the API enforces workspace isolation independently of the browser.

## Portfolio website description

FlowForge brings project planning, task assignment, deadlines, and team updates into one workspace. The demo follows a release task from assignment through review and shows how the board and reporting update for two signed-in users.

## Four-minute demonstration

1. Sign in as the workspace owner and introduce the workspace, project, and release deadline.
2. Invite a second account and open the board in a separate browser session. Create and assign a task, move it to Review, and reload to show persistence.
3. Add a checklist item and comment. Show the second browser receiving the live board update and marking a notification as read.
4. Complete the task, open the dashboard and calendar, and search for the task from the header.
5. Close with tenant authorization, Flyway, the test results, and the deployment status.

## Screenshot checklist

- [Dashboard with live data](screenshots/dashboard.png)
- [Desktop Kanban board](screenshots/kanban.png)
- [Mobile Kanban board](screenshots/mobile-kanban.png)
- Optional follow-up captures include the sign-in screen, task detail and calendar. Use disposable data and hide any invitation code or private address.

Future enhancements include project-private visibility, an email invitation delivery option, an OpenAPI contract, larger-scale event delivery, and broader accessibility and load testing.
