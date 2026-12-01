package com.interviewiq.security;

import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.exception.RateLimitUnavailableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("Redis Rate Limiter Service Unit Tests")
class RedisRateLimiterServiceTest {

    @Mock
    private ObjectProvider<StringRedisTemplate> redisTemplateProvider;

    @Mock
    private StringRedisTemplate redisTemplate;

    private RedisFeatureProperties properties;
    private RedisRateLimiterService rateLimiterService;

    @BeforeEach
    void setUp() {
        properties = new RedisFeatureProperties();
        properties.getRateLimit().setEnabled(true);
        properties.getRateLimit().setFailClosed(true);

        RedisFeatureProperties.RuleProperties loginRule = new RedisFeatureProperties.RuleProperties();
        loginRule.setMaxRequests(5);
        loginRule.setWindowSeconds(60);
        properties.getRateLimit().getRules().put("login", loginRule);

        rateLimiterService = new RedisRateLimiterService(redisTemplateProvider, properties);
    }

    @Test
    @DisplayName("Should allow requests within configured limit")
    void consume_WithinLimit_ReturnsAllowed() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), eq(List.of("interviewiq:rl:login:ip:1.2.3.4")),
                eq("5"), eq("60")))
                .thenReturn(List.of(1L, 4L, 60L));

        RateLimitResult result = rateLimiterService.consume("login", "ip:1.2.3.4", 10, 60);

        assertTrue(result.allowed());
        assertEquals(5, result.limit());
        assertEquals(4L, result.remaining());
        assertEquals(0L, result.retryAfterSeconds());
    }

    @Test
    @DisplayName("Should block requests exceeding limit and return Retry-After TTL")
    void consume_ExceedsLimit_ReturnsBlockedWithRetryAfter() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), eq(List.of("interviewiq:rl:login:ip:1.2.3.4")),
                eq("5"), eq("60")))
                .thenReturn(List.of(0L, 0L, 42L));

        RateLimitResult result = rateLimiterService.consume("login", "ip:1.2.3.4", 10, 60);

        assertFalse(result.allowed());
        assertEquals(5, result.limit());
        assertEquals(0L, result.remaining());
        assertEquals(42L, result.retryAfterSeconds());
    }

    @Test
    @DisplayName("Should fail closed when Redis is unavailable")
    void consume_WhenRedisUnavailable_ThrowsRateLimitUnavailableException() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), anyList(), any(), any()))
                .thenThrow(new RedisConnectionFailureException("Redis down"));

        assertThrows(RateLimitUnavailableException.class,
                () -> rateLimiterService.consume("login", "ip:1.2.3.4", 5, 60));
    }

    @Test
    @DisplayName("Should handle Integer/Number elements returned by Redis script without ClassCastException")
    void consume_IntegerScriptResult_ParsesSafely() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.execute(any(RedisScript.class), anyList(), any(), any()))
                .thenReturn(List.of(1, 3, 45));

        RateLimitResult result = rateLimiterService.consume("login", "ip:1.2.3.4", 5, 60);

        assertTrue(result.allowed());
        assertEquals(3L, result.remaining());
    }
}
