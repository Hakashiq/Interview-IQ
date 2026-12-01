package com.interviewiq.security;

/**
 * Outcome of an atomic Redis rate-limit check.
 */
public record RateLimitResult(
        boolean allowed,
        int limit,
        long remaining,
        long retryAfterSeconds
) {
}
