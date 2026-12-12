# FlowForge technical interview preparation

FlowForge was developed as a portfolio application for coordinating work across teams. The core challenge was keeping the browser responsive while PostgreSQL remains the authority for access, ordering, and analytics. Use the [architecture diagrams](architecture.md), [API reference](api.md), and [release verification](release-review.md) to support the walkthrough.

## Frontend and REST

1. **Why did you build FlowForge?** I wanted to implement a project workflow end to end, including cross-user authorization, durable updates, and reporting.
2. **What happens when I open Projects?** React Router renders the protected layout. TanStack Query requests the selected workspace's project page through Axios.
3. **What is in Zustand?** Session state and browser theme preferences. Remote workspace and project data belong in TanStack Query.
4. **Why use query invalidation?** A successful mutation can affect lists and summaries. Refreshing their keys gets authoritative server results.
5. **How is the cache scoped?** A protected provider creates a query client per mounted authenticated user, while remote resource keys include the workspace.
6. **How does the client communicate credentials?** The Axios interceptor attaches the bearer token to protected requests. Login and registration stay public.
7. **What distinguishes a 401 from a 403?** A 401 means acceptable authentication is missing. A 403 means identity is recognized but lacks permission.
8. **What if an old request returns 401 after a new sign-in?** The interceptor compares the request's bearer token to the current session before clearing it.
9. **How do browser and server expiry agree?** The API returns the token's actual expiry timestamp. The client uses it for the timer and rechecks on focus or visibility changes.
10. **What happens if a page fails to render?** The protected layout has a route error boundary and a reload action. Query failures use separate error states.

## API, security, and tenancy

11. **What is Spring MVC responsible for?** It maps routes, binds DTOs, validates inputs, and serializes responses.
12. **What does Spring Security do?** It defines public routes, runs JWT authentication, and distinguishes unauthenticated from forbidden requests.
13. **What does a JWT signature prove here?** A successfully verified signature shows the token was issued by a holder of the application key and its signed contents were retained.
14. **Why load the user on authenticated requests?** The filter can check enabled status and the current account credential version.
15. **How does logout revoke a token?** The API records a fingerprint with the token's expiry. Subsequent protected requests reject revoked fingerprints.
16. **What does password change do to other logins?** It increments the account credential version, so earlier tokens no longer match.
17. **What is the offline logout limitation?** The browser clears local state immediately. The server cannot record revocation without receiving the logout request.
18. **How are passwords stored?** BCrypt stores a salted hash. The API checks the byte limit before hashing or matching.
19. **How is authentication throttled?** PostgreSQL counts requests in minute buckets by source and, for login, source plus normalized account. Exceeding the limit returns 429 and Retry-After.
20. **Why check permissions in services as well as the filter?** A valid account might belong to a different workspace or lack the role required to modify the resource.
21. **How do the roles differ?** Workspace owners manage membership and roles. Managers can administer projects and permitted invitations. Members have workspace access and task-edit rights based on ownership, assignment, or collaboration.
22. **How are invitations protected?** A random code is shown to the inviter. The database stores its hash, expected email, and expiry, and acceptance is transactional and single-use.
23. **What does CORS do?** It controls which browser origins can access cross-origin API responses. Resource authorization still happens on the backend.

## Database, Kanban, and live updates

24. **Why PostgreSQL?** Relationships, uniqueness, transactions, constraints, and reporting queries fit the workspace and task model.
25. **Why use both JPA and JdbcClient?** JPA handles project persistence and optimistic locking. JdbcClient makes explicit SQL natural for reporting, board transitions, and security counters.
26. **How is cross-workspace data consistency enforced?** Composite foreign keys link task and collaborator records to their workspace-scoped parents.
27. **How does drag-and-drop persist?** The UI sends the target state, the item it should precede, and its current version. The API computes and writes the resulting rank.
28. **How do you handle concurrent task moves?** A project-row lock serializes board mutations and a task version catches stale writes. The API can reject a move whose anchor disappeared.
29. **Why use gaps between task ranks?** Most moves can pick an intermediate rank without rewriting every card. The column is renumbered when the gap runs out.
30. **How do archives work?** Archive timestamps remove projects or tasks from active views while retaining their stored records and history.
31. **How are migrations applied?** Flyway runs numbered SQL migrations and verifies their checksums and version history. Subsequent changes use new migrations.
32. **How do live updates work?** An authenticated SSE stream sends a small workspace-change signal. The browser refetches the relevant data through normal authorization.
33. **How are notification reads persisted?** A user-event association records the read state separately from the event.
34. **How is project progress calculated?** The dashboard derives the share of completed active tasks from stored task states. A project's manual status is separate.

## Demo and dashboard follow-up

**How does the demo avoid duplicate or shared data?** The API locks the caller's account row, checks a unique owner-to-demo mapping, and seeds the workspace within one transaction. The existing project and task services create the records. The API blocks demo invites.

**How does the portfolio show real project card progress?** The project page is filtered and authorized first. Two batched queries collect active-task totals and up to four active participant names for those project IDs. Progress is computed from done tasks rather than a stored or random percentage.

## Delivery and trade-offs

35. **What does Docker Compose coordinate?** The database, backend, and HTTPS gateway are configured as services, with private networks, persistent volumes, and mounted secret files.
36. **What does CI verify?** The workflow defines backend tests against PostgreSQL, frontend lint and builds, Playwright, and image builds. Local and hosted results are recorded separately.
37. **What was a hard engineering decision?** Task move requests must remain correct under concurrent browser edits. The chosen design combines serialized ordering with version checks.
38. **What would you improve next?** I would verify a hosted rehearsal, add broader browser and load coverage, and evaluate shorter-lived sessions or an HttpOnly-cookie model against deployment requirements.
