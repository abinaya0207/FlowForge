# Professional UI and QA review

The React and Spring Boot application retains its existing workspace, project, task, and authentication workflows. The redesign adds shared surfaces, status badges, progress indicators, participant initials, clear focus styles, and responsive presentation across the workspace and account screens.

## What changed

- The Dashboard uses live statistics, project progress, collaboration activity, and a 30-day deadline list from the calendar API.
- Project cards show priority and status, two batched task counts, and up to four active project participant initials. The board displays status lanes, visual drag grips, assignee initials, dates, descriptions, and checklist progress.
- The welcome guide gives new users a first workspace action and explains the steps that follow. The optional private demo creates two sample projects, five tasks, and supplies sample checklist entries.
- Inviting someone already in the workspace previously produced the same generic Teams error as unrelated actions. The UI now provides the existing-member message directly and handles the API's separate pending-invitation conflict.
- Authentication, settings, calendar, analytics, and notifications use the shared controls, surfaces, and feedback patterns.

## Verification

| Check | Result |
| --- | --- |
| Backend | 12 Maven tests passed, and Maven packaged the executable API. Flyway applied all eight migrations in isolated PostgreSQL. |
| Frontend | ESLint, TypeScript, four regression tests, and the Vite production build passed. |
| Browser | Three headless Edge workflows passed. Coverage includes auth, private-demo onboarding, profile editing, workspace rename and switching, duplicate-member invitations, live task collaboration, persisted board moves, calendar and search, notification read state, and responsive navigation. |
| Runtime checks | The isolated browser backend and local review API responded to health checks. The review frontend serves the redesigned build. |
| Dependency and access review | npm audit reported no matching vulnerabilities. The dependency files are unchanged from the preceding runtime OSV review. Backend tests cover JWT revocation, authentication throttling, tenant isolation, demo privacy, and the workspace invitation conflict. |

See the [project report](project-report.md) for Windows startup and manual test steps, and the [deployment guide](deployment.md) for environment configuration. The optional private demo supports manual review without changing an existing workspace. Docker runtime verification, hosted CI, broader browser coverage, and public deployment remain separate from the local release.

## Screenshots

Browser captures from a synthetic test workspace show the [welcome screen](screenshots/welcome.png), [project cards](screenshots/projects.png), [dashboard](screenshots/dashboard.png), [Kanban board](screenshots/kanban.png), and [mobile board](screenshots/mobile-kanban.png).
