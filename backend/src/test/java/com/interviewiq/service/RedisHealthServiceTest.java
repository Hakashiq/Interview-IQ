package com.interviewiq.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("Redis Health Service Unit Tests")
class RedisHealthServiceTest {

    @Mock
    private ObjectProvider<RedisConnectionFactory> connectionFactoryProvider;

    @Mock
    private RedisConnectionFactory connectionFactory;

    @Mock
    private RedisConnection redisConnection;

    @Test
    @DisplayName("Should report UP when Redis responds with PONG")
    void checkHealth_WhenPingReturnsPong_ReturnsUp() {
        when(connectionFactoryProvider.getIfAvailable()).thenReturn(connectionFactory);
        when(connectionFactory.getConnection()).thenReturn(redisConnection);
        when(redisConnection.ping()).thenReturn("PONG");

        RedisHealthService service = new RedisHealthService(connectionFactoryProvider);

        assertEquals("UP", service.checkHealth());
        verify(redisConnection).close();
    }

    @Test
    @DisplayName("Should report DOWN when Redis connection fails")
    void checkHealth_WhenConnectionFails_ReturnsDown() {
        when(connectionFactoryProvider.getIfAvailable()).thenReturn(connectionFactory);
        when(connectionFactory.getConnection()).thenThrow(new RedisConnectionFailureException("Connection refused"));

        RedisHealthService service = new RedisHealthService(connectionFactoryProvider);

        assertEquals("DOWN", service.checkHealth());
    }

    @Test
    @DisplayName("Should report DOWN when RedisConnectionFactory is absent")
    void checkHealth_WhenFactoryMissing_ReturnsDown() {
        when(connectionFactoryProvider.getIfAvailable()).thenReturn(null);

        RedisHealthService service = new RedisHealthService(connectionFactoryProvider);

        assertEquals("DOWN", service.checkHealth());
    }
}
