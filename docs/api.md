# API

JSON requests use `Content-Type: application/json`. Protected endpoints require `Authorization: Bearer <token>`. Errors use Spring problem details where applicable. Typical statuses are `400` for invalid input, `401` for missing or invalid sessions, `403` for insufficient workspace permissions, `404` for missing or inaccessible resources, `409` for conflicting changes, and `429` for authentication throttling.

| Area | Routes |
|---|---|
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Account | `PATCH /api/account/profile`, `POST /api/account/password` |
| Workspaces | `GET /api/workspaces`, `POST /api/workspaces`, `POST /api/workspaces/demo`, `PATCH /api/workspaces/{workspace}` |
| Members | `GET /api/workspaces/{workspace}/members`, `PATCH /api/workspaces/{workspace}/members/{member}` |
| Invitations | `GET` and `POST /api/workspaces/{workspace}/invitations`, `DELETE /api/workspaces/{workspace}/invitations/{id}`, `POST /api/invitations/accept` |
| Projects | `GET` and `POST /api/workspaces/{workspace}/projects`, `GET`, `PUT`, and `DELETE /api/workspaces/{workspace}/projects/{project}` |
| Collaborators | `GET /api/workspaces/{workspace}/projects/{project}/collaborators`, `PUT /api/workspaces/{workspace}/projects/{project}/collaborators/{user}` |
| Board | `GET` and `POST /api/workspaces/{workspace}/projects/{project}/tasks`, `GET`, `PUT`, and `DELETE` on an individual task, `PATCH .../tasks/{task}/position` |
| Task details | `POST .../tasks/{task}/checklist`, `PATCH .../tasks/{task}/checklist/{item}`, `POST .../tasks/{task}/comments` |
| Insights | `GET .../workspaces/{workspace}/summary`, `GET .../workspaces/{workspace}/calendar`, `GET .../workspaces/{workspace}/activity`, `GET /api/search` |
| Notifications | `GET .../workspaces/{workspace}/activity?notifications=true`, `POST .../workspaces/{workspace}/notifications/read`, `GET .../workspaces/{workspace}/events` |

- Login accepts `email` and `password`. Registration additionally takes `fullName`. Authentication responses contain an `accessToken`, `expiresAt` as Unix milliseconds, `expiresIn` in seconds, and a public `user`.
- Workspace creation and rename accept `name`. Owners set member `role` and `active`. Invitation creation accepts `email` and `role`, and returns a one-time `code` for private delivery. Acceptance uses that `code` from the invited account.
- `POST /api/workspaces/demo` creates or reopens the caller's private sample workspace. It returns the usual workspace fields plus `demo: true`. The API rejects invitation creation for demo workspaces. An existing member and an already-pending invitation produce distinct `409` problem details in regular workspaces.
- A project-list response includes `cards`, keyed by project UUID, with `total`, `done`, and up to four active participant display names for the visible page.
- Project lists accept `q`, `priority`, `status`, `order`, `page`, and `size`. Project writes accept `name`, `description`, `deadline`, `priority`, and `status`. Updates include the latest `version`, and archive requests take `?version=...`. Collaborator updates accept `{ "active": true }`.
- A task write contains `title`, `description`, `state`, `priority`, `deadline`, optional `assigneeId`, and the latest `version` on updates. For a move, send `state`, `version`, and the optional `beforeId` of the task that should follow it in the destination column. Task archive takes `?version=...`.
- Checklist entries accept `title` and take `completed` on updates. Comments accept `body`. GET on a task returns its checklist, comments, and history.
- Summary accepts `days`. Calendar accepts ISO dates in `from` and `to`. Global search accepts `q` and searches the signed-in user's accessible workspaces. Notification read requests mark the supplied `event` or all current events when it is omitted.
- The event stream uses `text/event-stream` with a bearer header. A `workspace` event tells the client to refetch. Heartbeats keep the connection alive and clients reconnect after timeout.
