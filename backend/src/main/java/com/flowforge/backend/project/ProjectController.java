package com.flowforge.backend.project;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import java.util.UUID;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/workspaces/{workspace}/projects")
public class ProjectController {
    public enum Order { NEWEST, NAME, DEADLINE }
    public record ProjectPage(List<Project.View> items, long total, int page, int size, Map<UUID, CardDetails> cards) {}
    public record CardDetails(long total, long done, List<String> people) {}
    private record TaskCounts(UUID projectId, long total, long done) {}
    private record CardPerson(UUID projectId, String fullName) {}

    private final ProjectService projects;

    private final JdbcClient jdbc;

    public ProjectController(ProjectService projects, JdbcClient jdbc) {
        this.projects = projects;
        this.jdbc = jdbc;
    }

    @GetMapping
    public ProjectPage list(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                            @RequestParam(defaultValue = "") String q,
                            @RequestParam(required = false) Project.Status status,
                            @RequestParam(required = false) Project.Priority priority,
                            @RequestParam(defaultValue = "NEWEST") Order order,
                            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || page > 100000 || size < 1 || size > 100 || q.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pagination or search");
        }
        Sort sort = switch (order) {
            case NEWEST -> Sort.by(Sort.Direction.DESC, "createdAt");
            case NAME -> Sort.by("name");
            case DEADLINE -> Sort.by("deadline");
        };
        Page<Project.View> result = projects.list(actor.profile().id(), workspace, q, status, priority,
            PageRequest.of(page, size, sort.and(Sort.by("id"))));
        return new ProjectPage(result.getContent(), result.getTotalElements(), page, size, cards(workspace, result.getContent()));
    }

    private Map<UUID, CardDetails> cards(UUID workspace, List<Project.View> projects) {
        if (projects.isEmpty()) return Map.of();
        List<UUID> ids = projects.stream().map(Project.View::id).toList();
        Map<UUID, TaskCounts> counts = new HashMap<>();
        jdbc.sql("""
            SELECT project_id, count(*) AS total, count(*) FILTER (WHERE state = 'DONE') AS done
            FROM tasks WHERE workspace_id = :workspace AND project_id IN (:ids) AND archived_at IS NULL GROUP BY project_id
            """).param("workspace", workspace).param("ids", ids).query(TaskCounts.class).list()
            .forEach(row -> counts.put(row.projectId(), row));
        Map<UUID, List<String>> people = new HashMap<>();
        jdbc.sql("""
            WITH participants AS (
                SELECT p.id AS project_id, p.owner_id AS user_id, 0 AS sort FROM projects p
                WHERE p.workspace_id = :workspace AND p.id IN (:ids)
                UNION ALL
                SELECT c.project_id, c.user_id, 1 FROM project_collaborators c JOIN projects p ON p.id = c.project_id
                WHERE p.workspace_id = :workspace AND c.project_id IN (:ids) AND c.active AND c.user_id <> p.owner_id
            ), ranked AS (
                SELECT p.project_id, u.full_name, row_number() OVER (PARTITION BY p.project_id ORDER BY p.sort, u.full_name, u.id) AS slot
                FROM participants p JOIN users u ON u.id = p.user_id AND u.enabled
                JOIN workspace_members m ON m.workspace_id = :workspace AND m.user_id = u.id AND m.active
            )
            SELECT project_id, full_name FROM ranked WHERE slot <= 4 ORDER BY project_id, slot
            """).param("workspace", workspace).param("ids", ids).query(CardPerson.class).list()
            .forEach(row -> people.computeIfAbsent(row.projectId(), key -> new ArrayList<>()).add(row.fullName()));
        Map<UUID, CardDetails> cards = new HashMap<>();
        for (UUID id : ids) {
            var count = counts.getOrDefault(id, new TaskCounts(id, 0, 0));
            cards.put(id, new CardDetails(count.total(), count.done(), people.getOrDefault(id, List.of())));
        }
        return cards;
    }

    @GetMapping("/{id}")
    public Project.View get(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace, @PathVariable UUID id) {
        return projects.get(actor.profile().id(), workspace, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Project.View create(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                               @Valid @RequestBody ProjectService.Input input) {
        return projects.create(actor.profile().id(), workspace, input);
    }

    @PutMapping("/{id}")
    public Project.View update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                               @PathVariable UUID id, @Valid @RequestBody ProjectService.Input input) {
        return projects.update(actor.profile().id(), workspace, id, input);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                        @PathVariable UUID id, @RequestParam long version) {
        projects.archive(actor.profile().id(), workspace, id, version);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public org.springframework.http.ProblemDetail changed() {
        return org.springframework.http.ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Project changed. Reload and try again.");
    }
}
