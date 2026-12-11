package com.flowforge.backend.project;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import com.flowforge.backend.workspace.WorkspaceAccess;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/workspaces/{workspace}/projects/{project}/collaborators")
public class ProjectCollaborators {
    public record Collaborator(UUID id, String fullName, boolean owner) {}
    public record Input(@NotNull Boolean active) {}

    private final WorkspaceAccess access;
    private final JdbcClient jdbc;

    public ProjectCollaborators(WorkspaceAccess access, JdbcClient jdbc) {
        this.access = access;
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Collaborator> list(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                    @PathVariable UUID project) {
        access.requireMember(workspace, actor.profile().id());
        UUID owner = owner(workspace, project);
        return jdbc.sql("""
            SELECT u.id, u.full_name, u.id = :owner AS owner
            FROM users u JOIN workspace_members m ON m.user_id = u.id
            WHERE m.workspace_id = :workspace AND m.active AND u.enabled
              AND (u.id = :owner OR EXISTS (
                SELECT 1 FROM project_collaborators c WHERE c.project_id = :project AND c.user_id = u.id AND c.active
              ))
            ORDER BY owner DESC, lower(u.full_name), u.id
            """).param("owner", owner).param("workspace", workspace).param("project", project)
            .query(Collaborator.class).list();
    }

    @PutMapping("/{user}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace, @PathVariable UUID project,
                       @PathVariable UUID user, @Valid @RequestBody Input input) {
        access.requireManager(workspace, actor.profile().id());
        if (owner(workspace, project).equals(user)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project ownership is managed separately");
        }
        if (!jdbc.sql("""
            SELECT EXISTS (SELECT 1 FROM workspace_members m JOIN users u ON u.id = m.user_id
            WHERE m.workspace_id = ? AND m.user_id = ? AND m.active AND u.enabled)
            """).params(workspace, user).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Active member not found");
        }
        jdbc.sql("""
            INSERT INTO project_collaborators (workspace_id, project_id, user_id, active) VALUES (?, ?, ?, ?)
            ON CONFLICT (project_id, user_id) DO UPDATE SET active = EXCLUDED.active
            """).params(workspace, project, user, input.active()).update();
    }

    private UUID owner(UUID workspace, UUID project) {
        return jdbc.sql("SELECT owner_id FROM projects WHERE workspace_id = ? AND id = ? AND archived_at IS NULL")
            .params(workspace, project).query(UUID.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }
}
