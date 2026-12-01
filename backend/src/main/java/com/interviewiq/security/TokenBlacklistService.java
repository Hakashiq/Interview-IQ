package com.interviewiq.security;

/**
 * Service managing JWT access-token revocation state.
 */
public interface TokenBlacklistService {

    /**
     * Blacklists a valid access token until its natural expiration timestamp.
     *
     * @param accessToken raw JWT access token (never persisted or logged directly)
     */
    void blacklistToken(String accessToken);

    /**
     * Checks whether the given access token has been revoked.
     *
     * @param accessToken raw JWT access token
     * @return true if blacklisted, false otherwise
     */
    boolean isBlacklisted(String accessToken);
}
