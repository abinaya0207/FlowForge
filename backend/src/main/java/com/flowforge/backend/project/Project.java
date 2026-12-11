package com.flowforge.backend.project;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "projects")
public class Project {
    public enum Status { PLANNED, IN_PROGRESS, ON_HOLD, COMPLETED }
    public enum Priority { LOW, MEDIUM, HIGH, URGENT }

    public record View(UUID id, UUID workspaceId, UUID ownerId, String name, String description,
                       LocalDate deadline, Priority priority, Status status, long version) {}

    @Id UUID id;
    @Column(nullable = false) UUID workspaceId;
    @Column(nullable = false) UUID ownerId;
    @Column(nullable = false) String name;
    @Column(nullable = false) String description;
    LocalDate deadline;
    @Enumerated(EnumType.STRING) Priority priority;
    @Enumerated(EnumType.STRING) Status status;
    @Column(nullable = false) Instant createdAt;
    Instant archivedAt;
    @Version long version;

    protected Project() {}

    Project(UUID workspace, UUID owner) {
        id = UUID.randomUUID();
        workspaceId = workspace;
        ownerId = owner;
        createdAt = Instant.now();
    }

    View view() {
        return new View(id, workspaceId, ownerId, name, description, deadline, priority, status, version);
    }
}
