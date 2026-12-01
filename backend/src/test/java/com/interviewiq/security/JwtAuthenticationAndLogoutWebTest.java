package com.interviewiq.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewiq.entity.User;
import com.interviewiq.repository.RefreshTokenRepository;
import com.interviewiq.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:jwt_blacklist_test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.cache.type=simple",
        "spring.data.redis.repositories.enabled=false",
        "app.security.jwt.blacklist-enabled=true",
        "app.security.jwt.blacklist-fail-closed=true",
        "app.rate-limit.enabled=false"
})
@DisplayName("JWT Blacklist & Logout Integration Tests")
class JwtAuthenticationAndLogoutWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private StringRedisTemplate stringRedisTemplate;

    @MockBean
    private ValueOperations<String, String> valueOperations;

    private final Map<String, String> redisStore = new ConcurrentHashMap<>();
    private final AtomicBoolean simulateRedisOutage = new AtomicBoolean(false);

    @BeforeEach
    void setUpRedisMock() {
        redisStore.clear();
        simulateRedisOutage.set(false);

        when(stringRedisTemplate.opsForValue()).thenReturn(valueOperations);
        doAnswer(inv -> {
            if (simulateRedisOutage.get()) {
                throw new RedisConnectionFailureException("Redis connection refused");
            }
            String key = inv.getArgument(0);
            String val = inv.getArgument(1);
            Duration ttl = inv.getArgument(2);
            assertNotNull(ttl);
            assertTrue(ttl.toMillis() > 0);
            redisStore.put(key, val);
            return null;
        }).when(valueOperations).set(anyString(), anyString(), any(Duration.class));

        when(stringRedisTemplate.hasKey(anyString())).thenAnswer(inv -> {
            if (simulateRedisOutage.get()) {
                throw new RedisConnectionFailureException("Redis connection refused");
            }
            return redisStore.containsKey(inv.getArgument(0, String.class));
        });

        when(stringRedisTemplate.execute(any(RedisScript.class), anyList(), any(), any()))
                .thenReturn(List.of(1L, 9L, 60L));
    }

    @Test
    @DisplayName("Valid token authenticates, logout blacklists access token & revokes refresh token, subsequent use is rejected")
    void loginLogoutAndBlacklistLifecycle() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student@interviewiq.com\",\"password\":\"Student@123\"}"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String accessToken = loginJson.get("accessToken").asText();
        String refreshToken = loginJson.get("refreshToken").asText();

        // 1. Valid token works
        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("student@interviewiq.com"));

        // 2. Logout stores SHA-256 fingerprint in Redis and revokes SQL refresh token
        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk());

        String expectedKey = "interviewiq:jwt:blacklist:" + RedisTokenBlacklistService.sha256Hex(accessToken);
        assertTrue(redisStore.containsKey(expectedKey), "Hashed access token key must exist in Redis");
        assertTrue(refreshTokenRepository.findByTokenAndRevokedFalse(refreshToken).isEmpty(),
                "SQL refresh token must still be revoked");

        // 3. Subsequent request using blacklisted access token must be rejected with 401
        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Access token has been revoked"));
    }

    @Test
    @DisplayName("Expired JWT token is rejected with 401")
    void expiredTokenIsRejected() throws Exception {
        long originalExp = (long) ReflectionTestUtils.getField(jwtTokenProvider, "accessTokenExpiration");
        try {
            ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", -1000L);
            String expiredToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");

            mockMvc.perform(get("/api/users/profile")
                            .header("Authorization", "Bearer " + expiredToken))
                    .andExpect(status().isUnauthorized());
        } finally {
            ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", originalExp);
        }
    }

    @Test
    @DisplayName("Protected request fails closed with 503 when Redis is unavailable during blacklist check")
    void whenRedisUnavailable_FailsClosed() throws Exception {
        String validToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");
        simulateRedisOutage.set(true);

        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + validToken))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.path").value("/api/users/profile"));
    }

    @Test
    @DisplayName("Logout with Bearer header alone (no body) still blacklists access token")
    void logoutWithoutBody_StillBlacklistsAccessToken() throws Exception {
        String validToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + validToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + validToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.path").value("/api/users/profile"))
                .andExpect(jsonPath("$.message").value("Access token has been revoked"));
    }

    @Test
    @DisplayName("Existing valid JWT for a banned user is rejected by JwtAuthenticationFilter")
    void bannedUserJwtIsRejected() throws Exception {
        User student = userRepository.findByEmail("student@interviewiq.com").orElseThrow();
        String validToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");

        try {
            student.setBannedUntil(java.time.LocalDateTime.now().plusHours(2));
            userRepository.save(student);

            mockMvc.perform(get("/api/users/profile")
                            .header("Authorization", "Bearer " + validToken))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.path").value("/api/users/profile"));
        } finally {
            student.setBannedUntil(null);
            userRepository.save(student);
        }
    }
}
