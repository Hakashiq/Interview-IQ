package com.interviewiq.security;

public interface TokenBlacklistService {

    void blacklistToken(String accessToken);

    boolean isBlacklisted(String accessToken);
}
