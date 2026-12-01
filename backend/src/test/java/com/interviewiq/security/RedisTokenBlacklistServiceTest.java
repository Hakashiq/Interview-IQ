package com.interviewiq.security;

import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.exception.TokenRevocationCheckException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("Redis Token Blacklist Service Unit Tests")
class RedisTokenBlacklistServiceTest {

    @Mock
    private ObjectProvider<StringRedisTemplate> redisTemplateProvider;

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    private JwtTokenProvider jwtTokenProvider;
    private RedisFeatureProperties properties;
    private RedisTokenBlacklistService blacklistService;

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtSecret",
                "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970337336763979244226452948404D6351655468576D5A7134743777217A25432A46");
        ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", 600000L);
        ReflectionTestUtils.setField(jwtTokenProvider, "refreshTokenExpiration", 86400000L);

        properties = new RedisFeatureProperties();
        properties.getSecurity().getJwt().setBlacklistEnabled(true);
        properties.getSecurity().getJwt().setBlacklistFailClosed(true);

        blacklistService = new RedisTokenBlacklistService(redisTemplateProvider, jwtTokenProvider, properties);
    }

    @Test
    @DisplayName("Should store SHA-256 fingerprint key with remaining TTL and never store raw JWT")
    void blacklistToken_StoresHashedKeyWithRemainingTtl() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);

        String token = jwtTokenProvider.generateAccessToken("user@example.com");
        blacklistService.blacklistToken(token);

        ArgumentCaptor<String> keyCaptor = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<Duration> ttlCaptor = ArgumentCaptor.forClass(Duration.class);
        verify(valueOperations).set(keyCaptor.capture(), eq("revoked"), ttlCaptor.capture());

        String key = keyCaptor.getValue();
        assertTrue(key.startsWith("interviewiq:jwt:blacklist:"));
        assertFalse(key.contains(token), "Raw JWT must never be stored as a Redis key");
        assertEquals("interviewiq:jwt:blacklist:" + RedisTokenBlacklistService.sha256Hex(token), key);
        assertTrue(ttlCaptor.getValue().getSeconds() > 500 && ttlCaptor.getValue().getSeconds() <= 600);
    }

    @Test
    @DisplayName("Should skip Redis write for already expired tokens")
    void blacklistToken_ExpiredToken_SkipsRedis() {
        ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", -5000L);
        String expiredToken = jwtTokenProvider.generateAccessToken("expired@example.com");

        blacklistService.blacklistToken(expiredToken);

        verifyNoInteractions(redisTemplate);
    }

    @Test
    @DisplayName("Should return true when hashed token key exists in Redis")
    void isBlacklisted_WhenKeyExists_ReturnsTrue() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        String token = jwtTokenProvider.generateAccessToken("user@example.com");
        String expectedKey = "interviewiq:jwt:blacklist:" + RedisTokenBlacklistService.sha256Hex(token);
        when(redisTemplate.hasKey(expectedKey)).thenReturn(true);

        assertTrue(blacklistService.isBlacklisted(token));
    }

    @Test
    @DisplayName("Should fail closed when Redis is unavailable during blacklist lookup")
    void isBlacklisted_WhenRedisUnavailableAndFailClosed_ThrowsException() {
        when(redisTemplateProvider.getIfAvailable()).thenReturn(redisTemplate);
        String token = jwtTokenProvider.generateAccessToken("user@example.com");
        when(redisTemplate.hasKey(any())).thenThrow(new RedisConnectionFailureException("Connection refused"));

        assertThrows(TokenRevocationCheckException.class, () -> blacklistService.isBlacklisted(token));
    }
}
