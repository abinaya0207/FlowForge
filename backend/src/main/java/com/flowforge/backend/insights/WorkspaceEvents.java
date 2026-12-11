package com.flowforge.backend.insights;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import com.flowforge.backend.security.SessionSecurity;
import com.flowforge.backend.workspace.WorkspaceAccess;
import java.io.IOException;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class WorkspaceEvents {
    private static final long STREAM_TIMEOUT_MS = 55_000;
    private static final int MAX_STREAMS = 150;
    private final ConcurrentHashMap<UUID, Subscription> subscriptions = new ConcurrentHashMap<>();
    private final JdbcClient jdbc;
    private final WorkspaceAccess access;
    private final SessionSecurity sessions;

    public WorkspaceEvents(JdbcClient jdbc, WorkspaceAccess access, SessionSecurity sessions) {
        this.jdbc = jdbc;
        this.access = access;
        this.sessions = sessions;
    }

    @GetMapping(path = "/api/workspaces/{workspace}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public synchronized SseEmitter subscribe(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID workspace) {
        access.requireMember(workspace, user.profile().id());
        long open = subscriptions.values().stream().filter(item -> item.user.profile().id().equals(user.profile().id())).count();
        if (subscriptions.size() >= MAX_STREAMS || open >= 4) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Event streams are busy");
        }
        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MS);
        UUID id = UUID.randomUUID();
        subscriptions.put(id, new Subscription(user, workspace, emitter, latest(workspace)));
        emitter.onCompletion(() -> subscriptions.remove(id));
        emitter.onTimeout(() -> emitter.complete());
        emitter.onError(error -> subscriptions.remove(id));
        return emitter;
    }

    @Scheduled(initialDelay = 4_000, fixedDelay = 4_000)
    public void broadcast() {
        subscriptions.forEach((id, stream) -> {
            try {
                if (!authorized(stream)) {
                    subscriptions.remove(id);
                    stream.emitter.complete();
                    return;
                }
                long latest = latest(stream.workspace);
                if (latest > stream.lastEvent) {
                    stream.emitter.send(SseEmitter.event().name("workspace").data(Long.toString(latest)));
                    stream.lastEvent = latest;
                } else {
                    stream.emitter.send(SseEmitter.event().comment("heartbeat"));
                }
            } catch (IOException | RuntimeException error) {
                subscriptions.remove(id);
                stream.emitter.completeWithError(error);
            }
        });
    }

    private long latest(UUID workspace) {
        return jdbc.sql("SELECT coalesce(max(id), 0) FROM activity_events WHERE workspace_id = ?")
            .param(workspace).query(Long.class).single();
    }

    private boolean authorized(Subscription stream) {
        CurrentUser user = stream.user;
        return user.expiresAt().isAfter(Instant.now()) && !sessions.revoked(user.sessionFingerprint())
            && jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM workspace_members m JOIN users u ON u.id = m.user_id
                WHERE m.workspace_id = ? AND m.user_id = ? AND m.active AND u.enabled AND u.auth_version = ?)
                """).params(stream.workspace, user.profile().id(), user.authVersion()).query(Boolean.class).single();
    }

    private static class Subscription {
        private final CurrentUser user;
        private final UUID workspace;
        private final SseEmitter emitter;
        private long lastEvent;

        Subscription(CurrentUser user, UUID workspace, SseEmitter emitter, long lastEvent) {
            this.user = user;
            this.workspace = workspace;
            this.emitter = emitter;
            this.lastEvent = lastEvent;
        }
    }
}
