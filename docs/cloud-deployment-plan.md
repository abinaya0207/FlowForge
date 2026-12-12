# Deploy FlowForge with GitHub, Vercel, Render, and Neon

This is the public-hosting runbook. Complete the provider steps only after the release checkpoint, GitHub push, and public deployment have been approved. For same-origin self-hosting, use the [Docker Compose and Caddy guide](deployment.md).

~~~mermaid
flowchart LR
    GitHub --> CI["GitHub Actions verification"]
    GitHub --> Vercel["Vercel static React frontend"]
    GitHub --> Render["Render Docker Spring Boot API"]
    Browser -->|HTTPS| Vercel
    Browser -->|"HTTPS REST and authenticated SSE"| Render
    Render -->|"PostgreSQL TLS with certificate and hostname verification"| Neon["Neon PostgreSQL"]
~~~

## 1. GitHub

1. Commit the reviewed source after approval, then push to the approved repository after separate approval. Exclude local environment files, keys, and build output.
2. Run **FlowForge checks** in GitHub Actions. It runs the frontend checks, Maven tests with PostgreSQL, Playwright, hosted-frontend build, and container build and configuration checks.
3. Wait for the hosted checks before promoting the release. Provider deploys use the same reviewed Git revision. The Render template disables automatic deploys. On Vercel, use the project deployment settings to control automatic publishing.

## 2. Neon

1. Create a dedicated demo project and PostgreSQL database. Select a region near the backend. Use a database and role dedicated to FlowForge and give that role the schema permissions needed for Flyway and application writes.
2. Copy the **direct** connection hostname, without the `-pooler` suffix. The current app runs Flyway at startup and uses a bounded HikariCP connection pool. [Neon direct and pooled connection guidance](https://neon.com/docs/connect/connection-pooling)
3. Set the Render DB URL to `jdbc:postgresql://<direct-host>:5432/<database>`. Pass the username and password independently. Keep URI query parameters out of the DB URL so the cloud profile's PostgreSQL TLS settings apply. The cloud profile uses `verify-full` with the JVM trust store. [PostgreSQL JDBC SSL](https://jdbc.postgresql.org/documentation/ssl/)
4. Use only synthetic demo records. Check the plan's usage limits and backup or restore policy before launch. [Neon pricing](https://neon.com/pricing)

## 3. Render backend

Create a Docker Web Service from the approved repo, or select `deploy/render.yaml` as a Blueprint. Leave the service root at the repository root. Set Dockerfile path to `./backend/Dockerfile`, Docker context to `.`, and health check path to `/actuator/health/readiness`. The images use Java 25. The app binds to `0.0.0.0` with the platform's `PORT`. [Render web services](https://render.com/docs/web-services) ? [Blueprint reference](https://render.com/docs/blueprint-spec)

| Environment variable | Render value |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `cloud` |
| `PORT` | `10000` with the supplied Blueprint |
| `DB_URL` | Direct Neon JDBC URL from step 2 |
| `DB_USERNAME`, `DB_PASSWORD` | Private Neon role values |
| `JWT_SECRET` | A stable Base64 key generated from at least 32 cryptographically random bytes |
| `CORS_ALLOWED_ORIGINS` | Exact Vercel HTTPS origin without a trailing slash. Use commas for additional explicitly approved origins. |
| `DB_POOL_MAX` | `5` by default. Size against your Neon plan and number of API instances. |
| `JWT_EXPIRATION_MS` | Optional. Defaults to one hour. |
| `AUTH_LOGIN_PER_MINUTE`, `AUTH_REGISTER_PER_MINUTE`, `AUTH_ACCOUNT_PER_MINUTE` | Optional. Defaults are 30, 10, and 8. |

See the [backend environment example](../backend/.env.example). Keep the signing key stable across restarts unless intentionally invalidating sessions. At first start, Flyway applies migrations through V8. Check the Render logs for successful migration and request the readiness URL on the assigned HTTPS origin. It should return status `UP` and includes a database health check. Docker Compose uses its separate local configuration and is independent of the cloud profile.

The starter plan is a student demo option. Confirm free-tier sleep, build, and bandwidth limits before sharing the link. Depending on how Render presents the client address to the API, the current rate limits can share a proxy bucket. Verify the observed source addresses before increasing any limits or enabling forwarding. [Render free instance restrictions](https://render.com/docs/free)

## 4. Vercel frontend

Import the same approved GitHub repository and apply these settings before publishing.

| Setting | Vercel value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Node.js Version | `26.x` |
| Install / Build / Output | `npm ci` / `npm run build` / `dist`, also set in `vercel.json` |
| Production `VITE_API_URL` | The Render service HTTPS origin without a trailing slash |
| Preview `VITE_API_URL` | An approved HTTPS API origin when enabling previews |

[frontend/vercel.json](../frontend/vercel.json) rewrites direct SPA links to `index.html`. Vercel builds reject absent, HTTP, or path-bearing API origins in preview and production. Only public build settings belong in Vercel's `VITE_` variables. The backend owns database credentials and JWT secrets. [Vite SPA deployment on Vercel](https://vercel.com/docs/frameworks/frontend/vite) ? [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

Use the stable Vercel production hostname for the Render CORS allowlist. To test a preview, allowlist its exact origin or give it a separate staging API. After an API-origin change, trigger a new frontend build.

## 5. Verify after approval

1. Open the HTTPS frontend directly at `/login`, then hard-refresh `/projects` and `/tasks` after signing in. Static JS and CSS assets should load and the router should handle each route.
2. Verify the API readiness responds over HTTPS. From the production frontend, register and sign in as a test user. Confirm the preflight response allows that exact origin. Try a request with an unlisted origin and confirm it receives no CORS permission.
3. Create a workspace or open a private demo. Verify task updates from two accounts in a regular test workspace, including SSE reconnect after a cold start. Check token expiry, logout, and rate-limit responses.
4. Confirm Flyway is at V8 on Neon, the connection is TLS-protected, and the plan has headroom. Check error logs without exposing secrets. Verify a backup and rollback route before sharing a public link.

The local rehearsal does not verify provider certificates, hosted database connectivity, cold starts, or production SSE policy. These checks need the approved deployed environment.
