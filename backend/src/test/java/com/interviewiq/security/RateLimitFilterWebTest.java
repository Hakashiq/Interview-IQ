package com.interviewiq.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:ratelimit_test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.cache.type=simple",
        "spring.data.redis.repositories.enabled=false",
        "app.security.jwt.blacklist-enabled=false",
        "app.rate-limit.enabled=true",
        "app.rate-limit.fail-closed=true",
        "app.rate-limit.trust-forwarded-headers=false",
        "app.rate-limit.rules.login.max-requests=2",
        "app.rate-limit.rules.login.window-seconds=60",
        "app.rate-limit.rules.recommendations.max-requests=2",
        "app.rate-limit.rules.recommendations.window-seconds=60"
})
@DisplayName("Distributed Rate Limit Filter Integration Tests")
class RateLimitFilterWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private StringRedisTemplate stringRedisTemplate;

    private final Map<String, AtomicInteger> counters = new ConcurrentHashMap<>();
    private final AtomicBoolean simulateRedisOutage = new AtomicBoolean(false);

    @BeforeEach
    void setUp() {
        counters.clear();
        simulateRedisOutage.set(false);

        when(stringRedisTemplate.execute(any(RedisScript.class), anyList(), any(), any()))
                .thenAnswer(inv -> {
                    if (simulateRedisOutage.get()) {
                        throw new RedisConnectionFailureException("Redis unavailable");
                    }
                    @SuppressWarnings("unchecked")
                    List<String> keys = inv.getArgument(1);
                    String key = keys.get(0);
                    long limit = Long.parseLong(inv.getArgument(2).toString());
                    long window = Long.parseLong(inv.getArgument(3).toString());

                    int count = counters.computeIfAbsent(key, k -> new AtomicInteger(0)).incrementAndGet();
                    long allowed = count <= limit ? 1L : 0L;
                    long remaining = Math.max(0L, limit - count);
                    return List.of(allowed, remaining, window);
                });
    }

    @Test
    @DisplayName("Enforces per-IP limits on login, ignores spoofed X-Forwarded-For, and isolates separate IPs")
    void loginRateLimit_PerIpAndRetryAfter() throws Exception {
        String body = "{\"email\":\"student@interviewiq.com\",\"password\":\"Student@123\"}";

        // IP 10.0.0.1: 2 requests allowed
        mockMvc.perform(post("/api/auth/login")
                        .with(req -> { req.setRemoteAddr("10.0.0.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(header().string("X-RateLimit-Limit", "2"))
                .andExpect(header().string("X-RateLimit-Remaining", "1"));

        mockMvc.perform(post("/api/auth/login")
                        .with(req -> { req.setRemoteAddr("10.0.0.1"); return req; })
                        .header("X-Forwarded-For", "99.99.99.99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(header().string("X-RateLimit-Remaining", "0"));

        // 3rd request from same IP (even with spoofed X-Forwarded-For) -> 429
        mockMvc.perform(post("/api/auth/login")
                        .with(req -> { req.setRemoteAddr("10.0.0.1"); return req; })
                        .header("X-Forwarded-For", "88.88.88.88")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        // Separate IP 10.0.0.2 still has its own independent quota
        mockMvc.perform(post("/api/auth/login")
                        .with(req -> { req.setRemoteAddr("10.0.0.2"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Enforces per-user limits independently across authenticated users")
    void protectedEndpointRateLimit_PerAuthenticatedUser() throws Exception {
        String studentToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");
        String mentorToken = jwtTokenProvider.generateAccessToken("mentor@interviewiq.com");

        mockMvc.perform(post("/api/recommendations/generate")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/recommendations/generate")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/recommendations/generate")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        // Different authenticated user from the same IP is unaffected
        mockMvc.perform(post("/api/recommendations/generate")
                        .header("Authorization", "Bearer " + mentorToken))
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("Fails closed with 503 when Redis is unavailable for rate limiting")
    void whenRedisUnavailable_Returns503() throws Exception {
        simulateRedisOutage.set(true);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student@interviewiq.com\",\"password\":\"Student@123\"}"))
                .andExpect(status().isServiceUnavailable());
    }
}
