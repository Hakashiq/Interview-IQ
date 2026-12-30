package com.interviewiq.controller;

import com.interviewiq.security.JwtTokenProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.test.context.TestPropertySource;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:health_test;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.cache.type=simple",
        "spring.data.redis.repositories.enabled=false",
        "app.security.jwt.blacklist-enabled=false",
        "app.rate-limit.enabled=false",
        "app.jwt.secret=dGVzdC1vbmx5LWp3dC1zZWNyZXQta2V5LWZvci1pbnRlcnZpZXdpcS1hdXRvbWF0ZWQtdGVzdHMtMDEyMzQ1Njc=",
        "spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.data.redis.RedisReactiveAutoConfiguration"
})
@DisplayName("Admin Redis Health Check Web Tests")
class AdminHealthEndpointWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private RedisConnectionFactory redisConnectionFactory;

    @Test
    @DisplayName("Reports live UP/DOWN Redis health in /api/admin/detailed-stats without leaking secrets")
    void detailedStats_ReflectsLiveRedisStatus() throws Exception {
        String adminToken = jwtTokenProvider.generateAccessToken("admin@interviewiq.com");
        RedisConnection conn = mock(RedisConnection.class);
        when(conn.ping()).thenReturn("PONG");
        when(redisConnectionFactory.getConnection()).thenReturn(conn);

        mockMvc.perform(get("/api/admin/detailed-stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.systemHealth.redis").value("UP"));

        when(redisConnectionFactory.getConnection())
                .thenThrow(new RedisConnectionFailureException("redis://secretpass@prod-redis:6379 refused"));

        mockMvc.perform(get("/api/admin/detailed-stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.systemHealth.redis").value("DOWN"))
                .andExpect(content().string(not(containsString("secretpass"))))
                .andExpect(content().string(not(containsString("prod-redis"))));
    }

    @Test
    @DisplayName("Denies ROLE_MENTOR and ROLE_STUDENT access to /api/admin/**")
    void adminEndpoints_DenyNonAdminRoles() throws Exception {
        String mentorToken = jwtTokenProvider.generateAccessToken("mentor@interviewiq.com");
        String studentToken = jwtTokenProvider.generateAccessToken("student@interviewiq.com");

        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + mentorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/detailed-stats")
                        .header("Authorization", "Bearer " + mentorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }
}
