CREATE TABLE demo_workspaces (
    owner_id UUID PRIMARY KEY REFERENCES users(id),
    workspace_id UUID UNIQUE NOT NULL REFERENCES workspaces(id)
);
