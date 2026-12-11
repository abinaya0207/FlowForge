package com.flowforge.backend.security;

import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthRateLimit {
    public enum Action { LOGIN, REGISTER }
    private final JdbcClient jdbc;
    private final int login;
    private final int register;
    private final int perAccount;

    public AuthRateLimit(JdbcClient jdbc, @Value("${app.auth.rate.login}") int login,
                         @Value("${app.auth.rate.register}") int register,
                         @Value("${app.auth.rate.login-per-account-source}") int perAccount) {
        if (login < 1 || register < 1 || perAccount < 1) {
            throw new IllegalArgumentException("Authentication rate limits must be positive");
        }
        this.jdbc = jdbc;
        this.login = login;
        this.register = register;
        this.perAccount = perAccount;
    }

    public void check(Action action, String address, String email) {
        long now = Instant.now().getEpochSecond();
        String source = action.name() + "/" + address;
        int limit = action == Action.LOGIN ? login : register;
        boolean limited = increment(source, now / 60, limit) > limit;
        if (!limited && action == Action.LOGIN) {
            String normalized = email.strip().toLowerCase(Locale.ROOT);
            limited = increment(source + "/" + normalized, now / 60, perAccount) > perAccount;
        }
        if (limited) {
            throw new TooManyAttempts(60 - now % 60);
        }
    }

    private int increment(String source, long minute, int limit) {
        return jdbc.sql("""
            INSERT INTO auth_rate_counters (scope, minute, attempts) VALUES (?, ?, 1)
            ON CONFLICT (scope, minute) DO UPDATE SET attempts = LEAST(auth_rate_counters.attempts + 1, ?)
            RETURNING attempts
            """).params(SessionSecurity.fingerprint(source), minute, limit + 1).query(Integer.class).single();
    }

    private static class TooManyAttempts extends ResponseStatusException {
        private final long seconds;

        TooManyAttempts(long seconds) {
            super(HttpStatus.TOO_MANY_REQUESTS, "Too many authentication attempts");
            this.seconds = seconds;
        }

        @Override
        public HttpHeaders getHeaders() {
            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.RETRY_AFTER, Long.toString(seconds));
            return headers;
        }
    }
}
