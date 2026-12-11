package com.flowforge.backend.task;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workspaces/{workspace}/projects/{project}/tasks")
public class TaskController {
    public record ItemInput(@NotBlank @Size(max = 160) String title) {}
    public record ItemUpdate(@NotNull Boolean completed) {}
    public record CommentInput(@NotBlank @Size(max = 2000) String body) {}
    private final TaskService tasks;

    public TaskController(TaskService tasks) {
        this.tasks = tasks;
    }

    @GetMapping
    public List<TaskService.Task> board(@AuthenticationPrincipal CurrentUser actor,
                                       @PathVariable UUID workspace, @PathVariable UUID project) {
        return tasks.board(actor.profile().id(), workspace, project);
    }

    @GetMapping("/{id}")
    public TaskService.Detail detail(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                     @PathVariable UUID project, @PathVariable UUID id) {
        return tasks.detail(actor.profile().id(), workspace, project, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskService.Task create(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                    @PathVariable UUID project, @Valid @RequestBody TaskService.Input input) {
        return tasks.create(actor.profile().id(), workspace, project, input);
    }

    @PutMapping("/{id}")
    public TaskService.Task update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                    @PathVariable UUID project, @PathVariable UUID id, @Valid @RequestBody TaskService.Input input) {
        return tasks.update(actor.profile().id(), workspace, project, id, input);
    }

    @PatchMapping("/{id}/position")
    public TaskService.Task move(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                  @PathVariable UUID project, @PathVariable UUID id, @Valid @RequestBody TaskService.Move move) {
        return tasks.move(actor.profile().id(), workspace, project, id, move);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                        @PathVariable UUID project, @PathVariable UUID id, @RequestParam long version) {
        tasks.archive(actor.profile().id(), workspace, project, id, version);
    }

    @PostMapping("/{id}/checklist")
    @ResponseStatus(HttpStatus.CREATED)
    public TaskService.ChecklistItem item(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                                           @PathVariable UUID project, @PathVariable UUID id, @Valid @RequestBody ItemInput input) {
        return tasks.addItem(actor.profile().id(), workspace, project, id, input.title());
    }

    @PatchMapping("/{id}/checklist/{item}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void toggle(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                        @PathVariable UUID project, @PathVariable UUID id, @PathVariable UUID item,
                        @Valid @RequestBody ItemUpdate input) {
        tasks.toggleItem(actor.profile().id(), workspace, project, id, item, input.completed());
    }

    @PostMapping("/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public void comment(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                        @PathVariable UUID project, @PathVariable UUID id, @Valid @RequestBody CommentInput input) {
        tasks.comment(actor.profile().id(), workspace, project, id, input.body());
    }
}
