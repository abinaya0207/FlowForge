CREATE TABLE tasks (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL,
    project_id UUID NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    assignee_id UUID,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(4000) NOT NULL DEFAULT '',
    state VARCHAR(16) NOT NULL CHECK (state IN ('TODO', 'IN_PROGRESS', 'REVIEW', 'DONE')),
    priority VARCHAR(12) NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    deadline DATE,
    position BIGINT NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    archived_at TIMESTAMPTZ,
    FOREIGN KEY (workspace_id, project_id) REFERENCES projects(workspace_id, id),
    FOREIGN KEY (workspace_id, assignee_id) REFERENCES workspace_members(workspace_id, user_id),
    UNIQUE (workspace_id, id)
);
CREATE INDEX tasks_board_idx ON tasks (project_id, state, position, id) WHERE archived_at IS NULL;
CREATE INDEX tasks_workspace_deadlines_idx ON tasks (workspace_id, deadline) WHERE archived_at IS NULL;
CREATE INDEX tasks_workspace_assignee_idx ON tasks (workspace_id, assignee_id) WHERE archived_at IS NULL;

CREATE TABLE task_checklist (
    id UUID PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id),
    title VARCHAR(160) NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX task_checklist_task_idx ON task_checklist (task_id, created_at, id);

CREATE TABLE task_comments (
    id UUID PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES tasks(id),
    author_id UUID NOT NULL REFERENCES users(id),
    body VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX task_comments_task_idx ON task_comments (task_id, created_at, id);

CREATE TABLE activity_events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id),
    actor_id UUID NOT NULL REFERENCES users(id),
    task_id UUID,
    action VARCHAR(32) NOT NULL,
    subject VARCHAR(160) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (workspace_id, task_id) REFERENCES tasks(workspace_id, id)
);
CREATE INDEX activity_workspace_idx ON activity_events (workspace_id, id DESC);
CREATE INDEX activity_task_idx ON activity_events (task_id, id DESC);
