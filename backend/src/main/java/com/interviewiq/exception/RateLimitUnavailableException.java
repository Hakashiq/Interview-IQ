package com.interviewiq.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when distributed rate-limiting state cannot be checked due to Redis unavailability
 * under a fail-closed security policy.
 */
@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class RateLimitUnavailableException extends RuntimeException {
    public RateLimitUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    public RateLimitUnavailableException(String message) {
        super(message);
    }
}
