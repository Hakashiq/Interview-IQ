package com.interviewiq.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.stereotype.Service;

/**
 * Performs live Redis connectivity checks using RedisConnectionFactory.
 */
@Service
public class RedisHealthService {

    private static final Logger logger = LoggerFactory.getLogger(RedisHealthService.class);

    private final ObjectProvider<RedisConnectionFactory> connectionFactoryProvider;

    public RedisHealthService(ObjectProvider<RedisConnectionFactory> connectionFactoryProvider) {
        this.connectionFactoryProvider = connectionFactoryProvider;
    }

    /**
     * Verifies Redis connectivity by issuing a PING command.
     *
     * @return "UP" when Redis responds with PONG, otherwise "DOWN"
     */
    public String checkHealth() {
        RedisConnectionFactory factory = connectionFactoryProvider.getIfAvailable();
        if (factory == null) {
            logger.warn("Redis health check: RedisConnectionFactory bean is unavailable");
            return "DOWN";
        }

        try (RedisConnection connection = factory.getConnection()) {
            String pong = connection.ping();
            if ("PONG".equalsIgnoreCase(pong)) {
                return "UP";
            }
            logger.warn("Redis health check returned unexpected PING response: {}", pong);
            return "DOWN";
        } catch (Exception ex) {
            logger.warn("Redis health check failed: {}", ex.getMessage());
            return "DOWN";
        }
    }
}
