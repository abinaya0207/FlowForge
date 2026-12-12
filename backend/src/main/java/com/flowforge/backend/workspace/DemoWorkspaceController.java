package com.flowforge.backend.workspace;

import com.flowforge.backend.project.Project;
import com.flowforge.backend.project.ProjectService;
import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import com.flowforge.backend.task.TaskService;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workspaces/demo")
public class DemoWorkspaceController {
    private final JdbcClient jdbc;
    private final WorkspaceController workspaces;
    private final ProjectService projects;
    private final TaskService tasks;

    public DemoWorkspaceController(JdbcClient jdbc, WorkspaceController workspaces, ProjectService projects, TaskService tasks) {
        this.jdbc = jdbc;
        this.workspaces = workspaces;
        this.projects = projects;
        this.tasks = tasks;
    }

    @PostMapping
    @Transactional
    public WorkspaceController.Workspace open(@AuthenticationPrincipal CurrentUser actor) {
        UUID owner = actor.profile().id();
        jdbc.sql("SELECT id FROM users WHERE id = ? FOR UPDATE").param(owner).query(UUID.class).single();
        var existing = jdbc.sql("""
            SELECT w.id, w.name, m.role, true AS demo FROM demo_workspaces d
            JOIN workspaces w ON w.id = d.workspace_id
            JOIN workspace_members m ON m.workspace_id = w.id AND m.user_id = d.owner_id
            WHERE d.owner_id = ? AND m.active
            """).param(owner).query(WorkspaceController.Workspace.class).optional();
        if (existing.isPresent()) {
            return existing.get();
        }

        var workspace = workspaces.create(actor, new WorkspaceController.WorkspaceInput("Demo Workspace"));
        jdbc.sql("INSERT INTO demo_workspaces (owner_id, workspace_id) VALUES (?, ?)").params(owner, workspace.id()).update();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        UUID portal = projects.create(owner, workspace.id(), new ProjectService.Input("Customer Portal Launch",
            "Prepare the self-service portal for a limited customer beta.", today.plusDays(12),
            Project.Priority.HIGH, Project.Status.IN_PROGRESS, null)).id();
        UUID reporting = projects.create(owner, workspace.id(), new ProjectService.Input("Operations Reporting",
            "Bring weekly delivery signals into one team report.", today.plusDays(22),
            Project.Priority.MEDIUM, Project.Status.PLANNED, null)).id();
        seed(owner, workspace.id(), portal, today.plusDays(2), "Confirm beta scope", "Agree on the workflows and accounts included in the beta.", TaskService.State.DONE);
        seed(owner, workspace.id(), portal, today.plusDays(4), "Review account recovery", "Check the recovery flow with the support team.", TaskService.State.REVIEW);
        UUID launchChecklist = seed(owner, workspace.id(), portal, today.plusDays(7), "Prepare release checklist", "Record verification steps and rollback contacts.", TaskService.State.IN_PROGRESS);
        seed(owner, workspace.id(), portal, today.plusDays(10), "Draft launch announcement", "Summarize the customer-facing changes and support channels.", TaskService.State.TODO);
        seed(owner, workspace.id(), reporting, today.plusDays(15), "Map data sources", "List the source and owner for each delivery metric.", TaskService.State.TODO);
        tasks.addItem(owner, workspace.id(), portal, launchChecklist, "Verify staging URLs");
        tasks.addItem(owner, workspace.id(), portal, launchChecklist, "Confirm the rollback owner");
        return new WorkspaceController.Workspace(workspace.id(), workspace.name(), workspace.role(), true);
    }

    private UUID seed(UUID owner, UUID workspace, UUID project, LocalDate deadline, String title,
                      String description, TaskService.State state) {
        return tasks.create(owner, workspace, project, new TaskService.Input(title, description,
            Project.Priority.MEDIUM, deadline, owner, state, null)).id();
    }
}
