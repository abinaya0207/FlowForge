package com.flowforge.backend.dto.response;

import com.flowforge.backend.entity.User;
import com.flowforge.backend.enums.Role;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(

    UUID id,

    String fullName,

    String email,

    Role role,

    Instant createdAt

) {

    public static UserResponse from(User user) {

        return new UserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getRole(),
            user.getCreatedAt()
        );

    }

}