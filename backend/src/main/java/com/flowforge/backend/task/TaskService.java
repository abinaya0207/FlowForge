package com.flowforge.backend.task;

import com.flowforge.backend.project.Project;
import com.flowforge.backend.workspace.WorkspaceAccess;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class TaskService {
    public enum State { TODO, IN_PROGRESS, REVIEW, DONE }
    public record Task(UUID id, UUID workspaceId, UUID projectId, UUID createdBy, UUID assigneeId,
                       String title, String description, State state, Project.Priority priority,
                       LocalDate deadline, long position, long version) {}
    public record Input(@NotBlank @Size(max = 160) String title, @Size(max = 4000) String description,
                        @NotNull Project.Priority priority, LocalDate deadline, UUID assigneeId,
                        @NotNull State state, Long version) {}
    public record Move(@NotNull State state, UUID beforeId, @NotNull @PositiveOrZero Long version) {}
    public record ChecklistItem(UUID id, String title, boolean completed) {}
    public record Comment(UUID id, String author, String body, OffsetDateTime createdAt) {}
    public record Event(long id, UUID taskId, String actor, String action, String subject, OffsetDateTime createdAt) {}
    public record Detail(Task task, List<ChecklistItem> checklist, List<Comment> comments, List<Event> history) {}

    private final JdbcClient jdbc;
    private final WorkspaceAccess access;

    public TaskService(JdbcClient jdbc, WorkspaceAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    public List<Task> board(UUID actor, UUID workspace, UUID project) {
        access.requireMember(workspace, actor);
        requireProject(workspace, project, false);
        return jdbc.sql("""
            SELECT * FROM tasks WHERE workspace_id = ? AND project_id = ? AND archived_at IS NULL
            ORDER BY state, position, id
            """).params(workspace, project).query(Task.class).list();
    }

    public Detail detail(UUID actor, UUID workspace, UUID project, UUID id) {
        access.requireMember(workspace, actor);
        requireProject(workspace, project, false);
        Task task = find(workspace, project, id);
        List<ChecklistItem> checklist = jdbc.sql("""
            SELECT id, title, completed FROM task_checklist WHERE task_id = ? ORDER BY created_at, id
            """).param(id).query(ChecklistItem.class).list();
        List<Comment> comments = jdbc.sql("""
            SELECT c.id, u.full_name AS author, c.body, c.created_at FROM task_comments c
            JOIN users u ON u.id = c.author_id WHERE c.task_id = ? ORDER BY c.created_at DESC, c.id LIMIT 100
            """).param(id).query(Comment.class).list();
        List<Event> history = jdbc.sql("""
            SELECT e.id, e.task_id, u.full_name AS actor, e.action, e.subject, e.created_at
            FROM activity_events e JOIN users u ON u.id = e.actor_id
            WHERE e.workspace_id = ? AND e.task_id = ? ORDER BY e.id DESC LIMIT 50
            """).params(workspace, id).query(Event.class).list();
        return new Detail(task, checklist, comments, history);
    }

    @Transactional
    public Task create(UUID actor, UUID workspace, UUID project, Input input) {
        access.requireMember(workspace, actor);
        requireProject(workspace, project, true);
        validateAssignee(workspace, input.assigneeId());
        UUID id = UUID.randomUUID();
        jdbc.sql("""
            INSERT INTO tasks (id, workspace_id, project_id, created_by, assignee_id, title,
                               description, state, priority, deadline, position)
            VALUES (:id, :workspace, :project, :actor, :assignee, :title, :description, :state,
                    :priority, :deadline, :position)
            """).param("id", id).param("workspace", workspace).param("project", project).param("actor", actor)
            .param("assignee", input.assigneeId()).param("title", input.title().strip())
            .param("description", description(input)).param("state", input.state().name())
            .param("priority", input.priority().name()).param("deadline", input.deadline())
            .param("position", nextPosition(project, input.state())).update();
        event(workspace, actor, id, "TASK_CREATED", input.title().strip());
        if (input.state() == State.DONE) event(workspace, actor, id, "TASK_COMPLETED", input.title().strip());
        return find(workspace, project, id);
    }

    @Transactional
    public Task update(UUID actor, UUID workspace, UUID project, UUID id, Input input) {
        Task task = editable(actor, workspace, project, id);
        requireVersion(task, input.version());
        validateAssignee(workspace, input.assigneeId());
        long position = task.state() == input.state() ? task.position() : nextPosition(project, input.state());
        jdbc.sql("""
            UPDATE tasks SET assignee_id = :assignee, title = :title, description = :description,
                state = :state, priority = :priority, deadline = :deadline, position = :position, version = version + 1
            WHERE id = :id
            """).param("id", id).param("assignee", input.assigneeId()).param("title", input.title().strip())
            .param("description", description(input)).param("state", input.state().name())
            .param("priority", input.priority().name()).param("deadline", input.deadline())
            .param("position", position).update();
        event(workspace, actor, id, task.state() != State.DONE && input.state() == State.DONE
            ? "TASK_COMPLETED" : "TASK_UPDATED", input.title().strip());
        return find(workspace, project, id);
    }

    @Transactional
    public Task move(UUID actor, UUID workspace, UUID project, UUID id, Move move) {
        Task task = editable(actor, workspace, project, id);
        requireVersion(task, move.version());
        List<UUID> ordered = new ArrayList<>(jdbc.sql("""
            SELECT id FROM tasks WHERE project_id = ? AND state = ? AND id <> ? AND archived_at IS NULL
            ORDER BY position, id
            """).params(project, move.state().name(), id).query(UUID.class).list());
        int index = move.beforeId() == null ? ordered.size() : ordered.indexOf(move.beforeId());
        if (index < 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Board changed. Reload and try again.");
        }
        long left = index == 0 ? 0 : position(ordered.get(index - 1));
        long right = index == ordered.size() ? left + 2048 : position(ordered.get(index));
        if (right - left <= 1) {
            for (int slot = 0; slot < ordered.size(); slot++) {
                jdbc.sql("UPDATE tasks SET position = ? WHERE id = ?").params((slot + 1) * 1024L, ordered.get(slot)).update();
            }
            left = index * 1024L;
            right = left + 1024;
        }
        jdbc.sql("UPDATE tasks SET state = ?, position = ?, version = version + 1 WHERE id = ?")
            .params(move.state().name(), left + (right - left) / 2, id).update();
        event(workspace, actor, id, task.state() != State.DONE && move.state() == State.DONE
            ? "TASK_COMPLETED" : "TASK_MOVED", task.title());
        return find(workspace, project, id);
    }

    @Transactional
    public void archive(UUID actor, UUID workspace, UUID project, UUID id, long version) {
        Task task = editable(actor, workspace, project, id);
        requireVersion(task, version);
        jdbc.sql("UPDATE tasks SET archived_at = now(), version = version + 1 WHERE id = ?").param(id).update();
        event(workspace, actor, id, "TASK_ARCHIVED", task.title());
    }

    @Transactional
    public ChecklistItem addItem(UUID actor, UUID workspace, UUID project, UUID taskId, String title) {
        Task task = editable(actor, workspace, project, taskId);
        UUID id = UUID.randomUUID();
        jdbc.sql("INSERT INTO task_checklist (id, task_id, title) VALUES (?, ?, ?)")
            .params(id, taskId, title.strip()).update();
        event(workspace, actor, taskId, "CHECKLIST_ADDED", task.title());
        return new ChecklistItem(id, title.strip(), false);
    }

    @Transactional
    public void toggleItem(UUID actor, UUID workspace, UUID project, UUID taskId, UUID item, boolean completed) {
        Task task = editable(actor, workspace, project, taskId);
        if (jdbc.sql("UPDATE task_checklist SET completed = ? WHERE task_id = ? AND id = ? AND completed <> ?")
            .params(completed, taskId, item, completed).update() == 1) {
            event(workspace, actor, taskId, "CHECKLIST_UPDATED", task.title());
            return;
        }
        if (!jdbc.sql("SELECT EXISTS (SELECT 1 FROM task_checklist WHERE task_id = ? AND id = ?)")
            .params(taskId, item).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Checklist item not found");
        }
    }

    @Transactional
    public void comment(UUID actor, UUID workspace, UUID project, UUID taskId, String body) {
        access.requireMember(workspace, actor);
        requireProject(workspace, project, true);
        Task task = find(workspace, project, taskId);
        jdbc.sql("INSERT INTO task_comments (id, task_id, author_id, body) VALUES (?, ?, ?, ?)")
            .params(UUID.randomUUID(), taskId, actor, body.strip()).update();
        event(workspace, actor, taskId, "COMMENT_ADDED", task.title());
    }

    private void event(UUID workspace, UUID actor, UUID task, String action, String subject) {
        jdbc.sql("INSERT INTO activity_events (workspace_id, actor_id, task_id, action, subject) VALUES (?, ?, ?, ?, ?)")
            .params(workspace, actor, task, action, subject).update();
    }

    private long nextPosition(UUID project, State state) {
        return jdbc.sql("SELECT COALESCE(max(position), 0) + 1024 FROM tasks WHERE project_id = ? AND state = ? AND archived_at IS NULL")
            .params(project, state.name()).query(Long.class).single();
    }

    private long position(UUID task) {
        return jdbc.sql("SELECT position FROM tasks WHERE id = ?").param(task).query(Long.class).single();
    }

    private Task editable(UUID actor, UUID workspace, UUID project, UUID id) {
        WorkspaceAccess.Role role = access.requireMember(workspace, actor);
        requireProject(workspace, project, true);
        Task task = find(workspace, project, id);
        if (!role.canManage() && !actor.equals(task.createdBy()) && !actor.equals(task.assigneeId())
            && !jdbc.sql("SELECT EXISTS (SELECT 1 FROM project_collaborators WHERE project_id = ? AND user_id = ? AND active)")
                .params(project, actor).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Task editor access required");
        }
        return task;
    }

    private Task find(UUID workspace, UUID project, UUID id) {
        return jdbc.sql("SELECT * FROM tasks WHERE workspace_id = ? AND project_id = ? AND id = ? AND archived_at IS NULL")
            .params(workspace, project, id).query(Task.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    private void requireProject(UUID workspace, UUID project, boolean lock) {
        String sql = "SELECT id FROM projects WHERE workspace_id = ? AND id = ? AND archived_at IS NULL";
        if (lock) {
            sql += " FOR UPDATE";
        }
        if (jdbc.sql(sql).params(workspace, project).query(UUID.class).optional().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found");
        }
    }

    private void validateAssignee(UUID workspace, UUID assignee) {
        if (assignee != null && !jdbc.sql("""
            SELECT EXISTS (SELECT 1 FROM workspace_members m JOIN users u ON u.id = m.user_id
            WHERE m.workspace_id = ? AND m.user_id = ? AND m.active AND u.enabled)
            """).params(workspace, assignee).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee must be an active workspace member");
        }
    }

    private void requireVersion(Task task, Long version) {
        if (version == null || version != task.version()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Task changed. Reload and try again.");
        }
    }

    private String description(Input input) {
        return input.description() == null ? "" : input.description().strip();
    }
}
