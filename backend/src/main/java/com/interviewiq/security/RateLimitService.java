package com.interviewiq.security;

public interface RateLimitService {

    RateLimitResult consume(String ruleName, String subjectKey, int maxRequests, long windowSeconds);
}
