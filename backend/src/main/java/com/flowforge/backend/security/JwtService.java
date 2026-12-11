package com.flowforge.backend.security;

import com.flowforge.backend.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

@Service
public class JwtService {

    public record IssuedToken(String value, long expiresAt) {}
    public record VerifiedToken(UUID userId, long authVersion, Instant expiresAt) {}

    private final SecretKey signingKey;
    private final JwtParser parser;
    private final long expiration;
    private final String issuer;

    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.expiration}") long expiration,
        @Value("${app.jwt.issuer}") String issuer
    ) {
        if (expiration < 1000 || expiration > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("JWT lifetime is outside the supported range");
        }
        signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        parser = Jwts.parser().verifyWith(signingKey).requireIssuer(issuer).build();
        this.expiration = expiration;
        this.issuer = issuer;
    }

    public IssuedToken generateToken(User user) {
        Date now = new Date();
        Date deadline = new Date((now.getTime() + expiration) / 1000 * 1000);
        String token = Jwts.builder()
            .subject(user.getId().toString())
            .id(UUID.randomUUID().toString())
            .issuer(issuer)
            .claim("ver", user.getAuthVersion())
            .issuedAt(now)
            .expiration(deadline)
            .signWith(signingKey, Jwts.SIG.HS256)
            .compact();

        return new IssuedToken(token, deadline.getTime());
    }

    public Optional<VerifiedToken> authenticate(String token) {
        try {
            Claims claims = parser.parseSignedClaims(token).getPayload();
            if (claims.getExpiration() == null || !claims.getExpiration().after(new Date())
                || claims.getSubject() == null) {
                return Optional.empty();
            }
            Long version = claims.get("ver", Long.class);
            return Optional.of(new VerifiedToken(UUID.fromString(claims.getSubject()),
                version == null ? 0 : version, claims.getExpiration().toInstant()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public long getExpirationInSeconds() {
        return expiration / 1000;
    }
}
