package com.flowforge.backend.controller;

import com.flowforge.backend.dto.request.LoginRequest;
import com.flowforge.backend.dto.request.RegisterRequest;
import com.flowforge.backend.dto.response.AuthResponse;
import com.flowforge.backend.service.AuthService;
import com.flowforge.backend.dto.response.UserResponse;
import com.flowforge.backend.security.JwtAuthenticationFilter.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {

        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
        @Valid @RequestBody RegisterRequest request
    ) {

        AuthResponse response =
            authService.register(request);

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(response);
    }

    @GetMapping("/me")
    public UserResponse currentUser(@AuthenticationPrincipal CurrentUser user) {
        return user.profile();
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody LoginRequest request
    ) {

        AuthResponse response =
            authService.login(request);

        return ResponseEntity.ok(response);
    }
}