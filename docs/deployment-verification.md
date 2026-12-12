# Public deployment verification

Prepared for GitHub source and CI, Vercel static hosting, a Render Docker API, and Neon PostgreSQL. Follow the [public-hosting runbook](cloud-deployment-plan.md) after the required approvals.

| Check | Result |
| --- | --- |
| Java and backend | Maven Wrapper verification on Java 25 passed 12 tests and packaged the executable Spring Boot JAR. |
| Database | Isolated PostgreSQL applied V1 through V8. The cloud profile connected to a TLS-only fixture using SCRAM and a locally trusted certificate. Database-backed readiness returned UP on the configured Render-style port. |
| Frontend | ESLint, TypeScript, Vite production build, 4 frontend regression tests, and 3 Playwright workflows passed. A Vercel-mode build accepted a valid HTTPS API origin and rejected an HTTP loopback origin. |
| Browser-facing configuration | The Vercel and Render files passed their published schema instance checks. Local trusted HTTPS verified redirection, a direct SPA route, a hashed JS asset, and a health proxy. |
| Production CORS | An approved exact HTTPS origin passed preflight with the expected allow-origin header. An unlisted origin received 403 without that header. |
| Docker and CI configuration | Compose and Caddy validators and actionlint passed locally. Docker Engine and hosted GitHub Actions remain pending. |
| Source and credentials | Current source files and reachable Git history passed credential-pattern checks. Ignore rules were checked for active environment files, certificates, database backups, generated output, and Vercel local state. Environment examples contain placeholders and blanks. |

The local review services and database were preserved. QA used a separate PostgreSQL instance and separate browser and API ports. Public deployment, the actual Neon endpoint and CA chain, managed certificates, proxy source-address behavior, and hosted SSE were not exercised. Recheck them using the runbook before sharing a public URL.
