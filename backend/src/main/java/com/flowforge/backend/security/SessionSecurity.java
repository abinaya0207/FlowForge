package com.flowforge.backend.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class SessionSecurity {
    private final JdbcClient jdbc;

    public SessionSecurity(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public boolean revoked(String fingerprint) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM revoked_sessions WHERE fingerprint = ? AND expires_at > now())")
            .param(fingerprint).query(Boolean.class).single();
    }

    public void revoke(String fingerprint, Instant deadline) {
        jdbc.sql("INSERT INTO revoked_sessions (fingerprint, expires_at) VALUES (?, ?) ON CONFLICT DO NOTHING")
            .params(fingerprint, OffsetDateTime.ofInstant(deadline, ZoneOffset.UTC)).update();
    }

    @Scheduled(initialDelay = 300_000, fixedDelay = 300_000)
    public void pruneTemporarySecurityState() {
        jdbc.sql("DELETE FROM revoked_sessions WHERE expires_at <= now()").update();
        jdbc.sql("DELETE FROM auth_rate_counters WHERE minute < ?")
            .param(Instant.now().getEpochSecond() / 60 - 2).update();
    }

    public static String fingerprint(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
