package com.flowforge.backend.controller;

import com.flowforge.backend.dto.response.UserResponse;
import com.flowforge.backend.repository.UserRepository;
import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account")
public class AccountController {
    public record ProfileInput(@NotBlank @Size(max = 100) String fullName) {}
    public record PasswordInput(@NotBlank @Size(max = 72) String currentPassword,
                                @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    private final UserRepository users;
    private final JdbcClient jdbc;
    private final PasswordEncoder encoder;

    public AccountController(UserRepository users, JdbcClient jdbc, PasswordEncoder encoder) {
        this.users = users;
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    @PatchMapping("/profile")
    @Transactional
    public UserResponse profile(@AuthenticationPrincipal CurrentUser actor, @Valid @RequestBody ProfileInput input) {
        String name = input.fullName().strip();
        if (name.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full name must contain at least 2 characters");
        }
        UserResponse profile = actor.profile();
        jdbc.sql("UPDATE users SET full_name = ?, updated_at = now() WHERE id = ?").params(name, profile.id()).update();
        return new UserResponse(profile.id(), name, profile.email(), profile.role(), profile.createdAt());
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void password(@AuthenticationPrincipal CurrentUser actor, @Valid @RequestBody PasswordInput input) {
        validateBytes(input.currentPassword());
        validateBytes(input.newPassword());
        UUID id = actor.profile().id();
        var user = users.findById(id).orElseThrow();
        if (!encoder.matches(input.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (input.currentPassword().equals(input.newPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different password");
        }
        int changed = jdbc.sql("""
            UPDATE users SET password_hash = ?, auth_version = auth_version + 1, updated_at = now()
            WHERE id = ? AND auth_version = ?
            """).params(encoder.encode(input.newPassword()), id, user.getAuthVersion()).update();
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The account changed. Sign in again.");
        }
    }

    private void validateBytes(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 bytes");
        }
    }
}
