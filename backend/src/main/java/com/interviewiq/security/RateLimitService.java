package com.interviewiq.security;

/**
 * Distributed rate-limiting contract.
 */
public interface RateLimitService {

    /**
     * Evaluates and consumes one request token for the specified rule and subject key.
     *
     * @param ruleName      configured rule identifier
     * @param subjectKey    IP or authenticated user identifier
     * @param maxRequests   fallback maximum requests per window if rule is not configured
     * @param windowSeconds fallback window duration in seconds
     * @return decision with remaining quota and reset/retry-after seconds
     */
    RateLimitResult consume(String ruleName, String subjectKey, int maxRequests, long windowSeconds);
}
