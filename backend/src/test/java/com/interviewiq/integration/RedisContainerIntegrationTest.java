package com.interviewiq.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewiq.config.CacheNames;
import com.interviewiq.dto.response.QuestionResponse;
import com.interviewiq.entity.Category;
import com.interviewiq.entity.Question;
import com.interviewiq.repository.CategoryRepository;
import com.interviewiq.repository.QuestionRepository;
import com.interviewiq.security.RateLimitResult;
import com.interviewiq.security.RateLimitService;
import com.interviewiq.security.RedisTokenBlacklistService;
import com.interviewiq.service.CacheInvalidationService;
import com.interviewiq.service.QuestionService;
import com.interviewiq.service.RedisHealthService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Full integration tests against a real Redis 7 container via Testcontainers.
 * Automatically skipped when no Docker daemon is available.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
@DisplayName("Redis 7 Container End-to-End Integration Tests")
class RedisContainerIntegrationTest {

    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>(DockerImageName.parse("redis:7-alpine"))
            .withExposedPorts(6379);

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
        registry.add("spring.cache.type", () -> "redis");
        registry.add("spring.datasource.url", () -> "jdbc:h2:mem:redis_tc_test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE");
        registry.add("spring.datasource.driver-class-name", () -> "org.h2.Driver");
        registry.add("spring.datasource.username", () -> "sa");
        registry.add("spring.datasource.password", () -> "");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
        registry.add("spring.jpa.properties.hibernate.dialect", () -> "org.hibernate.dialect.H2Dialect");
        registry.add("app.cache.ttl.questions", () -> "2s");
        registry.add("app.rate-limit.rules.login.max-requests", () -> "3");
        registry.add("app.rate-limit.rules.login.window-seconds", () -> "60");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StringRedisTemplate stringRedisTemplate;

    @Autowired
    private QuestionService questionService;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CacheInvalidationService cacheInvalidationService;

    @Autowired
    private RateLimitService rateLimitService;

    @Autowired
    private RedisHealthService redisHealthService;

    @Test
    @DisplayName("Real Redis caches questions, honors TTL expiration, and invalidates on eviction")
    void realRedisCachingAndTtl() throws InterruptedException {
        cacheInvalidationService.evictQuestions();
        List<QuestionResponse> first = questionService.getQuestions("Java", "MEDIUM");
        assertFalse(first.isEmpty());

        Set<String> keys = stringRedisTemplate.keys("interviewiq:cache:" + CacheNames.QUESTIONS + "*");
        assertNotNull(keys);
        assertFalse(keys.isEmpty(), "Expected Redis cache key for questions");

        // Verify TTL expiration (configured 2s)
        Thread.sleep(2300);
        Set<String> expiredKeys = stringRedisTemplate.keys("interviewiq:cache:" + CacheNames.QUESTIONS + "*");
        assertTrue(expiredKeys == null || expiredKeys.isEmpty(), "Cache key should expire after TTL");

        // Populate again and verify manual eviction
        questionService.getQuestions("Java", "MEDIUM");
        Category javaCat = categoryRepository.findByName("Java").orElseThrow();
        questionRepository.save(Question.builder()
                .category(javaCat)
                .questionText("Temp Redis Question")
                .idealAnswer("Answer")
                .difficulty("MEDIUM")
                .type("TECHNICAL")
                .build());
        cacheInvalidationService.evictQuestions();

        List<QuestionResponse> afterEvict = questionService.getQuestions("Java", "MEDIUM");
        assertTrue(afterEvict.stream().anyMatch(q -> "Temp Redis Question".equals(q.getQuestionText())));
    }

    @Test
    @DisplayName("Real Redis blacklists JWT on logout with TTL and blocks subsequent requests")
    void realRedisJwtBlacklistFlow() throws Exception {
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"student@interviewiq.com\",\"password\":\"Student@123\"}"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        String accessToken = json.get("accessToken").asText();
        String refreshToken = json.get("refreshToken").asText();

        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk());

        String redisKey = "interviewiq:jwt:blacklist:" + RedisTokenBlacklistService.sha256Hex(accessToken);
        assertEquals("revoked", stringRedisTemplate.opsForValue().get(redisKey));
        Long ttl = stringRedisTemplate.getExpire(redisKey);
        assertNotNull(ttl);
        assertTrue(ttl > 0);

        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Real Redis Lua rate limiter is atomic under concurrent requests")
    void realRedisConcurrentRateLimiting() throws Exception {
        int threads = 12;
        int limit = 5;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        List<Future<RateLimitResult>> futures = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                startGate.await();
                return rateLimitService.consume("concurrent-test", "user:burst", limit, 60);
            }));
        }
        startGate.countDown();

        int allowedCount = 0;
        int blockedCount = 0;
        for (Future<RateLimitResult> f : futures) {
            if (f.get(5, TimeUnit.SECONDS).allowed()) {
                allowedCount++;
            } else {
                blockedCount++;
            }
        }
        pool.shutdown();

        assertEquals(limit, allowedCount);
        assertEquals(threads - limit, blockedCount);
    }

    @Test
    @DisplayName("Real Redis health check reports UP for running container and DOWN for closed port")
    void realRedisHealthCheck() {
        assertEquals("UP", redisHealthService.checkHealth());

        LettuceConnectionFactory deadFactory = new LettuceConnectionFactory("localhost", 1);
        deadFactory.afterPropertiesSet();
        try {
            RedisHealthService deadHealth = new RedisHealthService(new org.springframework.beans.factory.ObjectProvider<>() {
                @Override public org.springframework.data.redis.connection.RedisConnectionFactory getObject(Object... args) { return deadFactory; }
                @Override public org.springframework.data.redis.connection.RedisConnectionFactory getIfAvailable() { return deadFactory; }
                @Override public org.springframework.data.redis.connection.RedisConnectionFactory getIfUnique() { return deadFactory; }
                @Override public org.springframework.data.redis.connection.RedisConnectionFactory getObject() { return deadFactory; }
            });
            assertEquals("DOWN", deadHealth.checkHealth());
        } finally {
            deadFactory.destroy();
        }
    }
}
