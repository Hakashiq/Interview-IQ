package com.interviewiq.security;

import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.exception.RateLimitUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;

/**
 * Atomic Redis-backed distributed rate limiter implemented via a single Lua script execution.
 */
@Service
public class RedisRateLimiterService implements RateLimitService {

    private static final Logger logger = LoggerFactory.getLogger(RedisRateLimiterService.class);
    private static final String KEY_PREFIX = "interviewiq:rl:";

    private static final String RATE_LIMIT_LUA = """
            local current = redis.call('INCR', KEYS[1])
            if current == 1 then
                redis.call('EXPIRE', KEYS[1], ARGV[2])
            end
            local ttl = redis.call('TTL', KEYS[1])
            if ttl < 0 then
                redis.call('EXPIRE', KEYS[1], ARGV[2])
                ttl = tonumber(ARGV[2])
            end
            local limit = tonumber(ARGV[1])
            local remaining = limit - current
            if remaining < 0 then
                remaining = 0
            end
            local allowed = 0
            if current <= limit then
                allowed = 1
            end
            return {allowed, remaining, ttl}
            """;

    private final ObjectProvider<StringRedisTemplate> redisTemplateProvider;
    private final RedisFeatureProperties properties;
    private final DefaultRedisScript<List> rateLimitScript;

    public RedisRateLimiterService(ObjectProvider<StringRedisTemplate> redisTemplateProvider,
                                   RedisFeatureProperties properties) {
        this.redisTemplateProvider = redisTemplateProvider;
        this.properties = properties;
        this.rateLimitScript = new DefaultRedisScript<>();
        this.rateLimitScript.setScriptText(RATE_LIMIT_LUA);
        this.rateLimitScript.setResultType(List.class);
    }

    @Override
    public RateLimitResult consume(String ruleName, String subjectKey, int defaultMaxRequests, long defaultWindowSeconds) {
        RedisFeatureProperties.RuleProperties rule = properties.getRateLimit()
                .getRuleOrDefault(ruleName, defaultMaxRequests, defaultWindowSeconds);
        int limit = Math.max(1, rule.getMaxRequests());
        long windowSeconds = Math.max(1L, rule.getWindowSeconds());

        if (!properties.getRateLimit().isEnabled()) {
            return new RateLimitResult(true, limit, limit, 0L);
        }

        StringRedisTemplate redisTemplate = redisTemplateProvider.getIfAvailable();
        if (redisTemplate == null) {
            return handleFailure(ruleName, limit, windowSeconds, "StringRedisTemplate unavailable", null);
        }

        String redisKey = KEY_PREFIX + ruleName + ":" + subjectKey;

        try {
            @SuppressWarnings("unchecked")
            List<Object> result = (List<Object>) redisTemplate.execute(
                    rateLimitScript,
                    Collections.singletonList(redisKey),
                    String.valueOf(limit),
                    String.valueOf(windowSeconds)
            );

            if (result == null || result.size() < 3) {
                return handleFailure(ruleName, limit, windowSeconds, "Unexpected null/short Lua response", null);
            }

            long allowedFlag = toLong(result.get(0), 0L);
            boolean allowed = allowedFlag == 1L;
            long remaining = Math.max(0L, toLong(result.get(1), 0L));
            long rawTtl = toLong(result.get(2), windowSeconds);
            long ttl = rawTtl > 0 ? rawTtl : windowSeconds;

            return new RateLimitResult(allowed, limit, remaining, allowed ? 0L : ttl);
        } catch (Exception ex) {
            return handleFailure(ruleName, limit, windowSeconds, ex.getMessage(), ex);
        }
    }

    private static long toLong(Object value, long fallback) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        if (value != null) {
            try {
                return Long.parseLong(value.toString());
            } catch (NumberFormatException ignored) {
                return fallback;
            }
        }
        return fallback;
    }

    private RateLimitResult handleFailure(String ruleName,
                                          int limit,
                                          long windowSeconds,
                                          String reason,
                                          Exception ex) {
        logger.error("Redis rate limiter failure [rule={}]: {}", ruleName, reason);
        if (properties.getRateLimit().isFailClosed()) {
            throw new RateLimitUnavailableException(
                    "Rate limiting service temporarily unavailable", ex);
        }
        logger.warn("Allowing request for rule={} because app.rate-limit.fail-closed=false", ruleName);
        return new RateLimitResult(true, limit, limit, windowSeconds);
    }
}
