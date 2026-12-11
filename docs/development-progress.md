# FlowForge development progress

## Phase 1 — Authentication

- [x] Review repository state, auth code, and ignore rules for local configuration, keys, keystores, and generated files.
- [x] Add a protected current-user endpoint and unify session expiry across browser events and API responses.
- [x] Review auth errors, JWT handling, registration validation, and CORS configuration.
- [x] Pass frontend lint, four session regression tests, and the production build.
- [x] Pass Maven verification with seven tests and package the executable backend JAR.
- [x] Pass a headless Edge smoke test against the built frontend, packaged backend, and isolated PostgreSQL.
- [x] Review the Git checkpoint candidates and run `git diff --check`.
- [ ] Obtain approval and commit the Phase 1 checkpoint.

### Verification

Run `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` in `frontend`. Run `mvnw.cmd verify` in `backend` with `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` set for an isolated PostgreSQL database. Flyway applies the schema to the database configured for that run.

The browser smoke test covered protected-route redirects, registration, invalid credentials, sign-in, profile display, reload, timer expiry, an elapsed deadline on a simulated visibility change, recovery from a protected `401`, and manual logout. Direct HTTP checks covered authenticated access, anonymous and expired-token `401` responses, and a member's `403` on an admin route.

The frontend defaults to `http://localhost:8080`. Set `VITE_API_URL` when building for a different API URL and set `CORS_ALLOWED_ORIGINS` to a comma-separated list of allowed frontend origins on the backend. `JWT_EXPIRATION_MS` defaults to one hour. A shorter value can be used in local expiry testing.

### Production follow-up

- [ ] Configure HTTPS and login and registration rate limits before public deployment.
- [ ] Revisit browser token storage and server-side revocation if the deployment requires immediate invalidation on logout. Local logout clears the browser session. An issued bearer token remains valid server-side until its deadline while the account remains enabled.

## Phase 2 — Projects

- [ ] Define workspace and project ownership before the first project migration. Start after approval.
