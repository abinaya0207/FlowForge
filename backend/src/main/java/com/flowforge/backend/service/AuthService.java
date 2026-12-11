package com.flowforge.backend.service;

import com.flowforge.backend.dto.request.LoginRequest;
import com.flowforge.backend.dto.request.RegisterRequest;
import com.flowforge.backend.dto.response.AuthResponse;
import com.flowforge.backend.dto.response.UserResponse;
import com.flowforge.backend.entity.User;
import com.flowforge.backend.enums.Role;
import com.flowforge.backend.repository.UserRepository;
import com.flowforge.backend.security.JwtService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String fallbackPasswordHash;

    public AuthService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.fallbackPasswordHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public AuthResponse register(RegisterRequest request) {

        String email = normalizeEmail(request.email());
        String fullName = request.fullName().trim();

        if (fullName.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full name must contain at least 2 characters");
        }

        validatePasswordLength(request.password());

        if (userRepository.existsByEmail(email)) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email is already registered"
            );
        }

        User user = new User();

        user.setFullName(fullName);
        user.setEmail(email);

        user.setPasswordHash(
            passwordEncoder.encode(request.password())
        );

        user.setRole(Role.MEMBER);
        user.setEnabled(true);

        User savedUser;

        try {

            savedUser = userRepository.saveAndFlush(user);

        } catch (DataIntegrityViolationException e) {
            if (e.getMostSpecificCause() instanceof SQLException sqlException
                && "23505".equals(sqlException.getSQLState())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
            }
            throw e;
        }

        return buildAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {

        String email = normalizeEmail(request.email());

        validatePasswordLength(request.password());

        User user = userRepository.findByEmail(email).orElse(null);
        String hash = user == null ? fallbackPasswordHash : user.getPasswordHash();
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);

        if (user == null || !user.isEnabled() || !passwordMatches) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password"
            );
        }

        return buildAuthResponse(user);
    }

    private AuthResponse buildAuthResponse(User user) {

        var token = jwtService.generateToken(user);

        return new AuthResponse(
            token.value(),
            "Bearer",
            jwtService.getExpirationInSeconds(),
            token.expiresAt(),
            UserResponse.from(user)
        );
    }

    private String normalizeEmail(String email) {

        return email.trim().toLowerCase(Locale.ROOT);
    }

    private void validatePasswordLength(String password) {

        if (password.getBytes(
            StandardCharsets.UTF_8
        ).length > 72) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must not exceed 72 bytes"
            );
        }
    }
}