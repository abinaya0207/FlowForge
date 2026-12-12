package com.flowforge.backend.workspace;

import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;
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
public class TeamController {
    public record Member(UUID id, String fullName, String email, WorkspaceAccess.Role role, boolean active) {}
    public record Invitation(UUID id, UUID workspaceId, String workspaceName, String email,
                             WorkspaceAccess.Role role, OffsetDateTime expiresAt) {}
    public record InviteInput(@NotBlank @Email @Size(max = 255) String email, @NotNull WorkspaceAccess.Role role) {}
    public record InvitationCode(String code) {}
    public record AcceptInput(@NotBlank @Size(max = 100) String code) {}
    public record Accepted(UUID workspaceId) {}
    public record MemberInput(@NotNull WorkspaceAccess.Role role, @NotNull Boolean active) {}

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String PENDING = "i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now()";
    private static final String INVITATIONS = """
        SELECT i.id, i.workspace_id, w.name AS workspace_name, i.email, i.role, i.expires_at
        FROM workspace_invitations i JOIN workspaces w ON w.id = i.workspace_id WHERE
        """;
    private final JdbcClient jdbc;
    private final WorkspaceAccess access;

    public TeamController(JdbcClient jdbc, WorkspaceAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @GetMapping("/workspaces/{workspace}/members")
    public List<Member> members(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace) {
        WorkspaceAccess.Role role = access.requireMember(workspace, actor.profile().id());
        return jdbc.sql("""
            SELECT u.id, u.full_name, u.email, m.role, m.active AND u.enabled AS active
            FROM workspace_members m JOIN users u ON u.id = m.user_id
            WHERE m.workspace_id = ? AND (? OR (m.active AND u.enabled))
            ORDER BY lower(u.full_name), u.id
            """).params(workspace, role.canManage()).query(Member.class).list();
    }

    @PatchMapping("/workspaces/{workspace}/members/{member}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void updateMember(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                             @PathVariable UUID member, @Valid @RequestBody MemberInput input) {
        requireOwner(workspace, actor.profile().id());
        requireAssignableRole(input.role());
        int changed = jdbc.sql("""
            UPDATE workspace_members SET role = ?, active = ?
            WHERE workspace_id = ? AND user_id = ? AND role <> 'OWNER'
            """).params(input.role().name(), input.active(), workspace, member).update();
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Editable member not found");
        }
    }

    @PatchMapping("/workspaces/{workspace}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void rename(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                       @Valid @RequestBody WorkspaceController.WorkspaceInput input) {
        requireOwner(workspace, actor.profile().id());
        jdbc.sql("UPDATE workspaces SET name = ? WHERE id = ?").params(input.name().strip(), workspace).update();
    }

    @GetMapping("/workspaces/{workspace}/invitations")
    public List<Invitation> pending(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace) {
        access.requireManager(workspace, actor.profile().id());
        return jdbc.sql(INVITATIONS + " i.workspace_id = ? AND " + PENDING + " ORDER BY i.created_at DESC LIMIT 100")
            .param(workspace).query(Invitation.class).list();
    }

    @PostMapping("/workspaces/{workspace}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public InvitationCode invite(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace,
                       @Valid @RequestBody InviteInput input) {
        WorkspaceAccess.Role role = access.requireManager(workspace, actor.profile().id());
        if (jdbc.sql("SELECT EXISTS (SELECT 1 FROM demo_workspaces WHERE workspace_id = ?)")
            .param(workspace).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Demo workspaces are private");
        }
        requireAssignableRole(input.role());
        if (role != WorkspaceAccess.Role.OWNER && input.role() == WorkspaceAccess.Role.MANAGER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only owners can invite managers");
        }
        String email = input.email().strip().toLowerCase(Locale.ROOT);
        if (jdbc.sql("""
            SELECT EXISTS (SELECT 1 FROM workspace_members m JOIN users u ON u.id = m.user_id
            WHERE m.workspace_id = ? AND u.email = ? AND m.active)
            """).params(workspace, email).query(Boolean.class).single()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This user is already a member");
        }
        jdbc.sql("""
            UPDATE workspace_invitations SET revoked_at = now()
            WHERE workspace_id = ? AND email = ? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at <= now()
            """).params(workspace, email).update();
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        if (jdbc.sql("""
            INSERT INTO workspace_invitations (id, workspace_id, invited_by, email, role, code_hash)
            VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
            """).params(UUID.randomUUID(), workspace, actor.profile().id(), email, input.role().name(), hash(code)).update() == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An invitation is already pending");
        }
        return new InvitationCode(code);
    }

    @DeleteMapping("/workspaces/{workspace}/invitations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void revoke(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID workspace, @PathVariable UUID id) {
        WorkspaceAccess.Role role = access.requireManager(workspace, actor.profile().id());
        if (jdbc.sql("""
            UPDATE workspace_invitations SET revoked_at = now()
            WHERE workspace_id = ? AND id = ? AND accepted_at IS NULL AND revoked_at IS NULL
            AND (? OR role = 'MEMBER')
            """).params(workspace, id, role == WorkspaceAccess.Role.OWNER).update() == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found");
        }
    }

    @PostMapping("/invitations/accept")
    @Transactional
    public Accepted accept(@AuthenticationPrincipal CurrentUser actor, @Valid @RequestBody AcceptInput input) {
        Invitation invitation = jdbc.sql(INVITATIONS + " i.code_hash = ? AND i.email = ? AND " + PENDING + " FOR UPDATE OF i")
            .params(hash(input.code().strip()), actor.profile().email()).query(Invitation.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found"));
        jdbc.sql("""
            INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, ?)
            ON CONFLICT (workspace_id, user_id) DO UPDATE SET active = TRUE, role = EXCLUDED.role
            WHERE NOT workspace_members.active AND workspace_members.role <> 'OWNER'
            """).params(invitation.workspaceId(), actor.profile().id(), invitation.role().name()).update();
        jdbc.sql("UPDATE workspace_invitations SET accepted_at = now() WHERE id = ?").param(invitation.id()).update();
        return new Accepted(invitation.workspaceId());
    }

    private static String hash(String code) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private void requireOwner(UUID workspace, UUID actor) {
        if (access.requireMember(workspace, actor) != WorkspaceAccess.Role.OWNER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Workspace owner access required");
        }
    }

    private void requireAssignableRole(WorkspaceAccess.Role role) {
        if (role == WorkspaceAccess.Role.OWNER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Owner is not an assignable role");
        }
    }
}
