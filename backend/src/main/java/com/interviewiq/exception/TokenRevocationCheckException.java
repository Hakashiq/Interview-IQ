package com.interviewiq.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when JWT revocation verification cannot be completed due to Redis unavailability
 * under a fail-closed security policy.
 */
@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class TokenRevocationCheckException extends RuntimeException {
    public TokenRevocationCheckException(String message, Throwable cause) {
        super(message, cause);
    }

    public TokenRevocationCheckException(String message) {
        super(message);
    }
}
