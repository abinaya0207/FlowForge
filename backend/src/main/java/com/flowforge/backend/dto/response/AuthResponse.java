package com.flowforge.backend.dto.response;

public record AuthResponse(

    String accessToken,

    String tokenType,

    long expiresIn,
    long expiresAt,

    UserResponse user

) {}