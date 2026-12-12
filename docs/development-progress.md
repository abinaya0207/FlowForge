# FlowForge development checklist

## Phase 1 - Authentication checkpoint

- [x] Verify registration, login, session expiry, protected responses, and logout.
- [x] Review working-tree and index candidates for credential markers and generated files.
- [x] Commit the approved checkpoint as `7fea22c`. Five unused starter assets were excluded.

## Phases 2-4 - Projects, tasks, and workspaces

- [x] Add workspace and project ownership, workspace roles, and explicit project collaborators.
- [x] Connect project creation, editing, archiving, filters, sorting, and pagination to PostgreSQL.
- [x] Add assigned tasks, deadlines, priorities, persistent Kanban status and order, checklists, comments, and task activity.
- [x] Add workspace creation and rename, one-time invitations, member roles, and deactivation.
- [x] Test tenant isolation, invitation replay rejection, collaborator permissions, archived record retention, and stale board moves.

## Phase 5 - Reporting and collaboration

- [x] Replace dashboard fixtures with persisted totals, project progress, throughput charts, and activity.
- [x] Add the deadline calendar, workspace-wide search, authenticated live events, and per-user notification read state.
- [x] Add profile and password settings, persistent theme switching, and mobile navigation.
- [x] Verify live board updates across two separate browser sessions.

## Phase 6 - Engineering and security

- [x] Add route-level error recovery, loading skeletons, empty states, responsive layouts, and accessible controls.
- [x] Add query indexes for workspace, board, deadlines, activity, invitations, and auth housekeeping. Split large frontend routes.
- [x] Add server logout revocation, password-change invalidation, and shared PostgreSQL auth rate limits.
- [x] Verify frontend lint and build, four frontend regression tests, and two Playwright workflows.
- [x] Verify the executable backend build and 11 tests. Run all seven Flyway migrations against a fresh PostgreSQL database.
- [x] Verify trusted local HTTPS, redirects, security headers, API proxying, and throttling from a client address exposed by the proxy.
- [x] Add Docker, Compose, and a GitHub Actions workflow. Validate the Compose schema and Caddyfile locally.
- [ ] Run the image builds and Compose stack smoke test on a Docker-enabled machine. This Windows workspace has no Docker engine.
- [ ] Observe a hosted GitHub Actions run after an approved push.

## Phase 7 - Portfolio and release

- [x] Document setup, production configuration, API endpoints, architecture, ER model, and the interview walkthrough.
- [x] Capture dashboard, desktop Kanban, and mobile Kanban screenshots from a seeded browser test workspace.
- [x] Review the checkpoint scope for secrets, credentials, and generated files.
- [x] Commit the approved Phases 2–7 checkpoint with the [final project report](project-report.md).
- [ ] Obtain separate approval before a push or actual cloud deployment.


## Final enhancement and release preparation

- [x] Run local QA against an isolated PostgreSQL database and review the application from checkpoint `7cb404a`.
- [x] Polish authentication, archive dialogs, focus handling, and responsive navigation.
- [x] Review npm and Maven runtime advisories and verify the Compose, Caddy, and CI definitions locally.
- [x] Prepare the release review, student hosting plan, portfolio material, and interview guide.
- [x] Prepare the audited release ZIP and verify its separate extraction and clean-source builds.
- [x] Create the approved local release checkpoint.
- [ ] Obtain separate approval for a GitHub push or public deployment.

See the [release review](release-review.md) for the latest verification and remaining release work.

Local tests used isolated PostgreSQL instances. The existing FlowForge database was left untouched. See [deployment and security](deployment.md) for token revocation behavior, external secrets, and public deployment configuration.
