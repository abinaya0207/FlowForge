package com.flowforge.backend.workspace;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {
    public record Workspace(UUID id, String name, WorkspaceAccess.Role role, boolean demo) {}
    public record WorkspaceInput(@NotBlank @Size(max = 100) String name) {}
    private final JdbcClient jdbc;

    public WorkspaceController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Workspace> list(@AuthenticationPrincipal CurrentUser actor) {
        return jdbc.sql("""
            SELECT w.id, w.name, m.role, EXISTS (SELECT 1 FROM demo_workspaces d WHERE d.workspace_id = w.id) AS demo FROM workspaces w
            JOIN workspace_members m ON m.workspace_id = w.id
            WHERE m.user_id = ? AND m.active ORDER BY lower(w.name), w.id
            """).param(actor.profile().id()).query(Workspace.class).list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Workspace create(@AuthenticationPrincipal CurrentUser actor, @Valid @RequestBody WorkspaceInput input) {
        UUID id = UUID.randomUUID();
        String name = input.name().strip();
        jdbc.sql("INSERT INTO workspaces (id, name) VALUES (?, ?)").params(id, name).update();
        jdbc.sql("INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'OWNER')")
            .params(id, actor.profile().id()).update();
        return new Workspace(id, name, WorkspaceAccess.Role.OWNER, false);
    }
}
