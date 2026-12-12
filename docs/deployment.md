# Deployment and configuration

The repository includes a Docker Compose deployment. The gateway publishes HTTP and HTTPS. The Spring API and PostgreSQL stay on private container networks. The Compose schema and local Caddy HTTPS proxy were verified. Run the container build and smoke test on a Docker-enabled host before approving a public deployment.

## Configuration

| Setting | Purpose |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Direct backend database configuration |
| `JWT_SECRET` | Base64-encoded signing key with at least 32 random bytes after decoding |
| `JWT_EXPIRATION_MS` | Backend token lifetime, default one hour |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowlist, with development origins as the default |
| `VITE_API_URL` | Build-time API origin. The gateway image builds with `/` for same-origin calls |
| `AUTH_LOGIN_PER_MINUTE` | Login attempts per client address, default 30 |
| `AUTH_ACCOUNT_PER_MINUTE` | Login attempts per address and normalized email, default 8 |
| `AUTH_REGISTER_PER_MINUTE` | Registration attempts per client address, default 10 |
| `FLOWFORGE_DOMAIN` | Gateway hostname, without a scheme or path |
| `FLOWFORGE_DB_PASSWORD_FILE`, `FLOWFORGE_JWT_SECRET_FILE` | External files mounted through Compose secrets |

Copy `.env.example` to a private `.env` and set the external secret-file paths. Store the secret files outside the repository. On Linux with file-backed mounts, the backend process runs as UID and GID `10001`. Give that group read access to the mounted secret files and keep them inaccessible to other users. Check equivalent permissions on the host running Docker Desktop.

Use `docker compose config --quiet` to check the local inputs, then `docker compose up --build` to run a local stack. Use `localhost` for local HTTPS. Caddy's local certificate is trusted only by clients that use the local CA. For a public hostname, configure DNS and allow access on ports 80 and 443 before starting Caddy. Its automatic HTTPS configuration provisions and renews certificates and redirects HTTP requests. [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https)

The Compose setup uses file-backed secrets. Keep the private backend port inaccessible from the internet. Caddy overwrites the forwarded client address and removes the incoming standardized forwarding header before forwarding to Spring. If you add a CDN or another proxy, configure trusted proxies deliberately before relying on the IP-based rate limits. [Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) / [Docker Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/)

## Public hosting

The [Vercel, Render, and Neon runbook](cloud-deployment-plan.md) covers the approved hosting layout, environment configuration, health checks, and post-deployment smoke test. The Compose layout below remains useful for self-hosting and local gateway validation.

## Docker Desktop on Windows

1. Follow the official Windows install guide for prerequisites and the WSL 2 backend. Install only after approving the system change. [Docker Desktop Windows installation](https://docs.docker.com/desktop/setup/install/windows-install/)
2. Start Docker Desktop with Linux containers. Run `docker version` and `docker compose version` in PowerShell to confirm that the engine and Compose plugin are available.
3. Set the Docker environment and external secret-file paths described above. Run `docker compose config --quiet`, `docker compose build`, and `docker compose up -d --wait` from the repository root.
4. Run `docker compose ps` and visit `https://localhost` using the local Caddy CA. Smoke-test sign-in, one workspace, and the dashboard. Use `docker compose stop` to stop the services while retaining their volumes.

## Demo data

Flyway V8 adds the demo mapping table. The backend seeds sample projects and tasks only when an authenticated user chooses the private demo. Demo workspaces are isolated by owner and block invitations. Provisioning uses the same project and task services as ordinary workspaces.

## Session and operational behavior

- Online sign-out persists the current token's fingerprint until expiry. A password change increments the account's credential version and invalidates every older token. Account disablement blocks future protected requests from that account.
- Local sign-out still clears the browser if the network is down. In that case the server cannot record the revocation, and previously issued bearer tokens can remain valid until expiry or an account-wide invalidation. Requests already executing at revocation time can complete. The client warns when server revocation fails.
- The frontend keeps its access token in session storage. There is no refresh token or silent renewal. The gateway applies a content security policy and HTTPS.
- The shared PostgreSQL rate counters use one-minute windows. They help limit abuse from individual sources and return `Retry-After`. Large public deployments should add infrastructure-level abuse controls in front of the application.
- Invitation codes are shown once to the inviting manager or owner and expire after seven days. The recipient must sign in with the intended email and enter the code. No email service is required.
- Keep PostgreSQL backups and test restore procedures before production use. Compose's database and certificate volumes persist across restarts. Use a dedicated environment for tests and maintain capacity for event-stream connections.
