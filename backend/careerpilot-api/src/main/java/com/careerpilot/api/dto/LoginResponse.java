
package com.careerpilot.api.dto;

public record LoginResponse(
        String message,
        String token,
        Long userId,
        String fullName,
        String email,
        String role
) {}
