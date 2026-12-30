package com.interviewiq.security;

public record RateLimitResult(
        boolean allowed,
        int limit,
        long remaining,
        long retryAfterSeconds
) {
}
