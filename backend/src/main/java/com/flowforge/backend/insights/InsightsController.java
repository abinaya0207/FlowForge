package com.flowforge.backend.insights;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import com.flowforge.backend.workspace.WorkspaceAccess;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
@Transactional(readOnly = true)
public class InsightsController {
    public record Totals(long projects, long activeTasks, long completedTasks, long members) {}
    public record Day(LocalDate day, long created, long completed) {}
    public record Distribution(String state, long count) {}
    public record Progress(UUID id, String name, String status, long total, long completed) {}
    public record Summary(Totals totals, List<Day> daily, List<Distribution> distribution, List<Progress> projects) {}
    public record Deadline(UUID id, UUID projectId, String kind, String title, LocalDate deadline, String status) {}
    public record SearchResult(UUID id, UUID workspaceId, UUID projectId, String workspaceName, String kind, String title) {}
    public record Activity(long id, UUID taskId, UUID projectId, String actor, String action, String subject,
                           OffsetDateTime createdAt, boolean read) {}

    private final JdbcClient jdbc;
    private final WorkspaceAccess access;

    public InsightsController(JdbcClient jdbc, WorkspaceAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @GetMapping("/workspaces/{workspace}/summary")
    public Summary summary(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                           @RequestParam(defaultValue = "7") int days) {
        access.requireMember(workspace, actor.profile().id());
        if (days < 1 || days > 90) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a period of 1 to 90 days");
        }
        Totals totals = jdbc.sql("""
            SELECT (SELECT count(*) FROM projects WHERE workspace_id = :workspace AND archived_at IS NULL) AS projects,
                   count(*) FILTER (WHERE t.state <> 'DONE') AS active_tasks,
                   count(*) FILTER (WHERE t.state = 'DONE') AS completed_tasks,
                   (SELECT count(*) FROM workspace_members m JOIN users u ON u.id = m.user_id
                    WHERE m.workspace_id = :workspace AND m.active AND u.enabled) AS members
            FROM tasks t JOIN projects p ON p.id = t.project_id
            WHERE t.workspace_id = :workspace AND t.archived_at IS NULL AND p.archived_at IS NULL
            """).param("workspace", workspace).query(Totals.class).single();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate start = today.minusDays(days - 1L);
        List<Day> daily = jdbc.sql("""
            SELECT d.day::date AS day,
                   count(e.id) FILTER (WHERE e.action = 'TASK_CREATED') AS created,
                   count(e.id) FILTER (WHERE e.action = 'TASK_COMPLETED') AS completed
            FROM generate_series(CAST(:start AS date), CAST(:today AS date), interval '1 day') AS d(day)
            LEFT JOIN activity_events e ON e.workspace_id = :workspace
                AND e.created_at >= d.day::date::timestamp AT TIME ZONE 'UTC'
                AND e.created_at < (d.day::date + 1)::timestamp AT TIME ZONE 'UTC'
                AND e.action IN ('TASK_CREATED', 'TASK_COMPLETED')
            GROUP BY d.day ORDER BY d.day
            """).param("workspace", workspace).param("start", start).param("today", today).query(Day.class).list();
        List<Distribution> distribution = jdbc.sql("""
            SELECT t.state, count(*) AS count FROM tasks t JOIN projects p ON p.id = t.project_id
            WHERE t.workspace_id = ? AND t.archived_at IS NULL AND p.archived_at IS NULL GROUP BY t.state ORDER BY t.state
            """).param(workspace).query(Distribution.class).list();
        List<Progress> projects = jdbc.sql("""
            SELECT p.id, p.name, p.status, count(t.id) AS total, count(t.id) FILTER (WHERE t.state = 'DONE') AS completed
            FROM projects p LEFT JOIN tasks t ON t.project_id = p.id AND t.archived_at IS NULL
            WHERE p.workspace_id = ? AND p.archived_at IS NULL GROUP BY p.id ORDER BY p.created_at DESC, p.id LIMIT 20
            """).param(workspace).query(Progress.class).list();
        return new Summary(totals, daily, distribution, projects);
    }

    @GetMapping("/workspaces/{workspace}/calendar")
    public List<Deadline> calendar(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                   @RequestParam LocalDate from, @RequestParam LocalDate to) {
        access.requireMember(workspace, actor.profile().id());
        if (to.isBefore(from) || to.isAfter(from.plusDays(366))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid calendar date range");
        }
        return jdbc.sql("""
            SELECT p.id, p.id AS project_id, 'PROJECT' AS kind, p.name AS title, p.deadline, p.status
            FROM projects p WHERE p.workspace_id = :workspace AND p.archived_at IS NULL AND p.deadline BETWEEN :from AND :to
            UNION ALL
            SELECT t.id, t.project_id, 'TASK', t.title, t.deadline, t.state
            FROM tasks t JOIN projects p ON p.id = t.project_id
            WHERE t.workspace_id = :workspace AND p.archived_at IS NULL AND t.archived_at IS NULL AND t.deadline BETWEEN :from AND :to
            ORDER BY deadline, title, id
            """).param("workspace", workspace).param("from", from).param("to", to).query(Deadline.class).list();
    }

    @GetMapping("/search")
    public List<SearchResult> search(@AuthenticationPrincipal CurrentUser actor, @RequestParam String q) {
        if (q.length() > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search is too long");
        }
        if (q.strip().length() < 2) {
            return List.of();
        }
        String pattern = "%" + q.strip().toLowerCase(Locale.ROOT).replace("!", "!!").replace("_", "!_").replace("%", "!%") + "%";
        return jdbc.sql("""
            WITH visible AS (
                SELECT w.id, w.name FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id
                WHERE m.user_id = :actor AND m.active
            )
            SELECT p.id, w.id AS workspace_id, p.id AS project_id, w.name AS workspace_name, 'PROJECT' AS kind, p.name AS title
            FROM projects p JOIN visible w ON w.id = p.workspace_id
            WHERE p.archived_at IS NULL AND (lower(p.name) LIKE :pattern ESCAPE '!' OR lower(p.description) LIKE :pattern ESCAPE '!')
            UNION ALL
            SELECT t.id, w.id, p.id, w.name, 'TASK', t.title
            FROM tasks t JOIN projects p ON p.id = t.project_id JOIN visible w ON w.id = t.workspace_id
            WHERE p.archived_at IS NULL AND t.archived_at IS NULL
            AND (lower(t.title) LIKE :pattern ESCAPE '!' OR lower(t.description) LIKE :pattern ESCAPE '!')
            ORDER BY title, id LIMIT 50
            """).param("actor", actor.profile().id()).param("pattern", pattern).query(SearchResult.class).list();
    }

    @GetMapping("/workspaces/{workspace}/activity")
    public List<Activity> activity(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                   @RequestParam(defaultValue = "false") boolean notifications) {
        UUID user = actor.profile().id();
        access.requireMember(workspace, user);
        return jdbc.sql("""
            SELECT e.id, e.task_id, t.project_id, u.full_name AS actor, e.action, e.subject, e.created_at,
                   r.event_id IS NOT NULL AS read
            FROM activity_events e JOIN users u ON u.id = e.actor_id
            LEFT JOIN tasks t ON t.id = e.task_id
            LEFT JOIN notification_reads r ON r.event_id = e.id AND r.user_id = :user
            WHERE e.workspace_id = :workspace AND (NOT :notifications OR e.actor_id <> :user)
            ORDER BY e.id DESC LIMIT 50
            """).param("user", user).param("workspace", workspace).param("notifications", notifications).query(Activity.class).list();
    }

    @PostMapping("/workspaces/{workspace}/notifications/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void read(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                     @RequestParam(required = false) Long event) {
        UUID user = actor.profile().id();
        access.requireMember(workspace, user);
        var query = jdbc.sql("""
            INSERT INTO notification_reads (user_id, event_id)
            SELECT :user, id FROM activity_events WHERE workspace_id = :workspace AND actor_id <> :user
            """ + (event == null ? "" : " AND id = :event") + " ON CONFLICT DO NOTHING")
            .param("user", user).param("workspace", workspace);
        if (event != null) {
            query.param("event", event);
        }
        query.update();
    }
}
