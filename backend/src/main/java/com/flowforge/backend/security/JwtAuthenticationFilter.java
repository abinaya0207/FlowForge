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
import java.util.List;

public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    public record CurrentUser(UserResponse profile) implements AuthenticatedPrincipal {
        @Override
        public String getName() {
            return profile.id().toString();
        }
    }

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
        JwtService jwtService,
        UserRepository userRepository
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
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
            jwtService.authenticate(token)
                .flatMap(userRepository::findById)
                .filter(user -> user.isEnabled())
                .ifPresent(user -> {

                    var authorities = List.of(
                        new SimpleGrantedAuthority(
                            "ROLE_" + user.getRole().name()
                        )
                    );

                    var authentication =
                        new UsernamePasswordAuthenticationToken(
                            new CurrentUser(UserResponse.from(user)),
                            null,
                            authorities
                        );

                    authentication.setDetails(
                        new WebAuthenticationDetailsSource()
                            .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
                });
        }

        filterChain.doFilter(request, response);
    }
}