package com.flowforge.backend.project;

import com.flowforge.backend.workspace.WorkspaceAccess;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ProjectService {
    public record Input(@NotBlank @Size(max = 120) String name, @Size(max = 2000) String description,
                        LocalDate deadline, @NotNull Project.Priority priority, @NotNull Project.Status status,
                        Long version) {}

    private final ProjectRepository projects;
    private final WorkspaceAccess access;

    public ProjectService(ProjectRepository projects, WorkspaceAccess access) {
        this.projects = projects;
        this.access = access;
    }

    public Page<Project.View> list(UUID actor, UUID workspace, String search, Project.Status status,
                                   Project.Priority priority, Pageable page) {
        access.requireMember(workspace, actor);
        Specification<Project> specification = (root, query, builder) -> builder.and(
            builder.equal(root.get("workspaceId"), workspace), builder.isNull(root.get("archivedAt")));
        if (!search.isBlank()) {
            String escaped = search.strip().toLowerCase(Locale.ROOT).replace("!", "!!").replace("%", "!%").replace("_", "!_");
            specification = specification.and((root, query, builder) -> builder.or(
                builder.like(builder.lower(root.get("name")), "%" + escaped + "%", '!'),
                builder.like(builder.lower(root.get("description")), "%" + escaped + "%", '!')));
        }
        if (status != null) {
            specification = specification.and((root, query, builder) -> builder.equal(root.get("status"), status));
        }
        if (priority != null) {
            specification = specification.and((root, query, builder) -> builder.equal(root.get("priority"), priority));
        }
        return projects.findAll(specification, page).map(Project::view);
    }

    public Project.View get(UUID actor, UUID workspace, UUID id) {
        access.requireMember(workspace, actor);
        return find(workspace, id).view();
    }

    @Transactional
    public Project.View create(UUID actor, UUID workspace, Input input) {
        access.requireManager(workspace, actor);
        Project project = new Project(workspace, actor);
        apply(project, input);
        return projects.saveAndFlush(project).view();
    }

    @Transactional
    public Project.View update(UUID actor, UUID workspace, UUID id, Input input) {
        access.requireManager(workspace, actor);
        Project project = find(workspace, id);
        checkVersion(project, input.version());
        apply(project, input);
        projects.flush();
        return project.view();
    }

    @Transactional
    public void archive(UUID actor, UUID workspace, UUID id, long version) {
        access.requireManager(workspace, actor);
        Project project = find(workspace, id);
        checkVersion(project, version);
        project.archivedAt = Instant.now();
    }

    private Project find(UUID workspace, UUID id) {
        return projects.findByIdAndWorkspaceIdAndArchivedAtIsNull(id, workspace)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
    }

    private void checkVersion(Project project, Long version) {
        if (version == null || project.version != version) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Project changed. Reload and try again.");
        }
    }

    private void apply(Project project, Input input) {
        project.name = input.name().strip();
        project.description = input.description() == null ? "" : input.description().strip();
        project.deadline = input.deadline();
        project.priority = input.priority();
        project.status = input.status();
    }
}
