package com.flowforge.backend.workspace;

import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class WorkspaceAccess {
    public enum Role {
        OWNER, MANAGER, MEMBER;

        public boolean canManage() {
            return this == OWNER || this == MANAGER;
        }
    }

    private final JdbcClient jdbc;

    public WorkspaceAccess(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Role requireMember(UUID workspace, UUID user) {
        return jdbc.sql("""
                SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND active
                """).params(workspace, user).query(String.class).optional().map(Role::valueOf)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workspace not found"));
    }

    public Role requireManager(UUID workspace, UUID user) {
        Role role = requireMember(workspace, user);
        if (!role.canManage()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Workspace manager access required");
        }
        return role;
    }
}
