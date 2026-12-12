# Portfolio hosting plan

Prepared for a separate approval. The optional [Render Blueprint](../deploy/render.yaml) describes a static frontend and Docker API. Use a dedicated managed PostgreSQL database in Neon for synthetic demo data. Reserve the default Compose configuration for the same-origin gateway setup.

## Cost and limits

The preview target is **USD 0 per month within the published free limits** as reviewed on December 12, 2026. Render offers free static hosting and a limited free API service. The API sleeps after 15 minutes without inbound traffic and may take about a minute to start again. Build time, bandwidth, and monthly service-hour limits apply. The free Render Postgres database expires after 30 days. [Render free service limits](https://render.com/docs/free)

Neon publishes a USD 0 plan with usage and storage caps. Check the live plan, region, project quotas, and support terms before provisioning. Any paid upgrade, custom domain purchase, or billing setup requires approval. [Neon pricing](https://neon.com/pricing)

## After approval

1. Create a dedicated Neon project. Create an application database and role that can run Flyway and operate its schema. Use the direct connection hostname and JDBC form `jdbc:postgresql://<database-host>:5432/<database>?sslmode=verify-full`. Use the role name and password as separate settings. Confirm the hosted JVM trusts the provider's certificate chain.
2. Connect the approved GitHub repository to Render and choose `deploy/render.yaml` as the Blueprint path. Alternatively create the two services with the same settings manually. Confirm the free plan and the assigned HTTPS hostnames before approving creation. [Render Blueprint reference](https://render.com/docs/blueprint-spec)
3. Configure the API with `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, a stable Base64 `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS` set to the exact static HTTPS origin without a trailing slash. Set the service port to 8080 and use `/actuator/health` for readiness.
4. Configure the frontend's build-time `VITE_API_URL` to the assigned API HTTPS origin. Rebuild if that origin changes. The SPA rewrite lets links such as `/projects` load directly. Render terminates HTTPS for each service. [Render web services](https://render.com/docs/web-services)
5. Verify TLS, CORS, Flyway, health, session expiry, two-account collaboration, SSE reconnect behavior, and throttling behind the provider's proxy. With the current split-host template, backend rate limiting can group requests under the platform proxy address. Confirm trusted forwarding before changing the backend to use a forwarded client IP.
6. Use only demo records. Review paid limits, backup policy, and rollback before a public release. Rotate any secret exposed during provisioning.

Public hosting and a hosted workflow run remain separate from local verification.
