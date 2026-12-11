package com.flowforge.backend.project;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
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
    public record ProjectPage(List<Project.View> items, long total, int page, int size) {}

    private final ProjectService projects;

    public ProjectController(ProjectService projects) {
        this.projects = projects;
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
        return new ProjectPage(result.getContent(), result.getTotalElements(), page, size);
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
