package com.flowforge.backend.controller;

import com.flowforge.backend.dto.request.LoginRequest;
import com.flowforge.backend.dto.request.RegisterRequest;
import com.flowforge.backend.dto.response.AuthResponse;
import com.flowforge.backend.service.AuthService;
import com.flowforge.backend.dto.response.UserResponse;
import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import com.flowforge.backend.security.AuthRateLimit;
import com.flowforge.backend.security.SessionSecurity;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthRateLimit rateLimit;
    private final SessionSecurity sessions;

    public AuthController(AuthService authService, AuthRateLimit rateLimit, SessionSecurity sessions) {

        this.authService = authService;
        this.rateLimit = rateLimit;
        this.sessions = sessions;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
        @Valid @RequestBody RegisterRequest request, HttpServletRequest http
    ) {

        rateLimit.check(AuthRateLimit.Action.REGISTER, http.getRemoteAddr(), request.email());
        AuthResponse response = authService.register(request);

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(response);
    }

    @GetMapping("/me")
    public UserResponse currentUser(@AuthenticationPrincipal CurrentUser user) {
        return user.profile();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal CurrentUser user) {
        sessions.revoke(user.sessionFingerprint(), user.expiresAt());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody LoginRequest request, HttpServletRequest http
    ) {

        rateLimit.check(AuthRateLimit.Action.LOGIN, http.getRemoteAddr(), request.email());
        AuthResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }
}