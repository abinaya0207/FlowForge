package com.flowforge.backend.security;

import com.flowforge.backend.dto.response.UserResponse;
import com.flowforge.backend.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticatedPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    public record CurrentUser(UserResponse profile, String sessionFingerprint, Instant expiresAt, long authVersion) implements AuthenticatedPrincipal {
        @Override
        public String getName() {
            return profile.id().toString();
        }
    }

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final SessionSecurity sessions;

    public JwtAuthenticationFilter(
        JwtService jwtService,
        UserRepository userRepository,
        SessionSecurity sessions
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.sessions = sessions;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader =
            request.getHeader("Authorization");

        if (authHeader == null ||
            !authHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            String fingerprint = SessionSecurity.fingerprint(token);
            jwtService.authenticate(token)
                .filter(verified -> !sessions.revoked(fingerprint))
                .ifPresent(verified -> userRepository.findById(verified.userId())
                    .filter(user -> user.isEnabled() && user.getAuthVersion() == verified.authVersion())
                    .ifPresent(user -> {

                    var authorities = List.of(
                        new SimpleGrantedAuthority(
                            "ROLE_" + user.getRole().name()
                        )
                    );

                    var authentication =
                        new UsernamePasswordAuthenticationToken(
                            new CurrentUser(UserResponse.from(user), fingerprint, verified.expiresAt(), verified.authVersion()),
                            null,
                            authorities
                        );

                    authentication.setDetails(
                        new WebAuthenticationDetailsSource()
                            .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
                }));
        }

        filterChain.doFilter(request, response);
    }
}