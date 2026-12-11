package com.flowforge.backend;

import com.flowforge.backend.config.PasswordConfig;
import com.flowforge.backend.config.SecurityConfig;
import com.flowforge.backend.controller.AuthController;
import com.flowforge.backend.entity.User;
import com.flowforge.backend.repository.UserRepository;
import com.flowforge.backend.security.JwtService;
import com.flowforge.backend.service.AuthService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AuthController.class, excludeAutoConfiguration = UserDetailsServiceAutoConfiguration.class)
@Import({SecurityConfig.class, PasswordConfig.class, AuthService.class, JwtService.class})
class AuthHttpTests {
    private static final byte[] SIGNING_BYTES = new byte[32];
    private static final UUID USER_ID = UUID.randomUUID();
    private static final String EMAIL = "member@example.test";
    private static final String PASSWORD = "Test-fixture-42";

    static {
        new SecureRandom().nextBytes(SIGNING_BYTES);
    }

    @DynamicPropertySource
    static void jwtConfiguration(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> Base64.getEncoder().encodeToString(SIGNING_BYTES));
    }

    @Autowired MockMvc mvc;
    @Autowired JwtService jwtService;
    @Autowired PasswordEncoder passwordEncoder;
    @MockitoBean UserRepository users;
    @MockitoBean com.flowforge.backend.security.AuthRateLimit rateLimit;
    @MockitoBean com.flowforge.backend.security.SessionSecurity sessions;
    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        ReflectionTestUtils.setField(user, "id", USER_ID);
        user.setFullName("Test Member");
        user.setEmail(EMAIL);
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
    }

    @Test
    void publicLoginAndRegistrationReturnUserAndDeadline() throws Exception {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(users.saveAndFlush(any(User.class))).thenReturn(user);

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"Member@example.test","password":"Test-fixture-42"}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").isString())
            .andExpect(jsonPath("$.expiresAt").isNumber())
            .andExpect(jsonPath("$.user.email").value(EMAIL))
            .andExpect(jsonPath("$.user.passwordHash").doesNotExist());

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName":"Test Member","email":"member@example.test","password":"Test-fixture-42"}
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.role").value("MEMBER"));
    }

    @Test
    void validationDuplicateRegistrationAndBadLoginReturnExpectedStatuses() throws Exception {
        when(users.existsByEmail(EMAIL)).thenReturn(true);
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user));

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"member@example.test","password":"wrong-password"}
                    """))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"fullName":"Test Member","email":"member@example.test","password":"Test-fixture-42"}
                    """))
            .andExpect(status().isConflict());
    }

    @Test
    void missingMalformedAndExpiredTokensAreRejectedBeforeLookup() throws Exception {
        String expired = Jwts.builder()
            .subject(USER_ID.toString()).issuer("FlowForge")
            .expiration(new Date(System.currentTimeMillis() - 60_000))
            .signWith(Keys.hmacShaKeyFor(SIGNING_BYTES), Jwts.SIG.HS256)
            .compact();

        mvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(header().string("WWW-Authenticate", "Bearer"));
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer invalid"))
            .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + expired))
            .andExpect(status().isUnauthorized());

        verifyNoInteractions(users);
    }

    @Test
    void validTokenUsesCurrentAccountAndRole() throws Exception {
        when(users.findById(USER_ID)).thenReturn(Optional.of(user));
        String authorization = "Bearer " + jwtService.generateToken(user).value();

        mvc.perform(get("/api/auth/me").header("Authorization", authorization))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value(EMAIL))
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/admin/example").header("Authorization", authorization))
            .andExpect(status().isForbidden());

        user.setEnabled(false);
        mvc.perform(get("/api/auth/me").header("Authorization", authorization))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void eachSignInIssuesADistinctToken() {
        assertNotEquals(jwtService.generateToken(user).value(), jwtService.generateToken(user).value());
    }

    @Test
    void configuredFrontendCanSendBearerRequests() throws Exception {
        mvc.perform(options("/api/auth/me")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "authorization"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
