package com.interviewiq.config;

import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.jsontype.BasicPolymorphicTypeValidator;
import com.fasterxml.jackson.databind.jsontype.PolymorphicTypeValidator;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Centralized Redis configuration for serialization, TTL-bounded caching,
 * and graceful degradation on non-security-critical cache errors.
 */
@Configuration
@EnableConfigurationProperties(RedisFeatureProperties.class)
public class RedisConfig implements CachingConfigurer {

    private static final Logger logger = LoggerFactory.getLogger(RedisConfig.class);
    private static final String CACHE_KEY_PREFIX = "interviewiq:cache:";

    private final RedisFeatureProperties properties;

    public RedisConfig(RedisFeatureProperties properties) {
        this.properties = properties;
    }

    /**
     * Dedicated ObjectMapper for Redis JSON serialization with strict type allowlisting.
     * Kept private (not exposed as a Spring bean) so HTTP REST JSON responses remain unaffected.
     */
    private GenericJackson2JsonRedisSerializer createJsonRedisSerializer() {
        PolymorphicTypeValidator typeValidator = BasicPolymorphicTypeValidator.builder()
                .allowIfSubType("com.interviewiq.")
                .allowIfSubType("java.util.")
                .allowIfSubType("java.lang.")
                .allowIfSubType("java.time.")
                .build();

        ObjectMapper redisMapper = new ObjectMapper();
        redisMapper.registerModule(new JavaTimeModule());
        redisMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        redisMapper.activateDefaultTyping(
                typeValidator,
                ObjectMapper.DefaultTyping.NON_FINAL,
                JsonTypeInfo.As.PROPERTY
        );
        return new GenericJackson2JsonRedisSerializer(redisMapper);
    }

    @Bean
    public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
        GenericJackson2JsonRedisSerializer jsonSerializer = createJsonRedisSerializer();
        StringRedisSerializer keySerializer = new StringRedisSerializer();

        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(keySerializer);
        template.setValueSerializer(jsonSerializer);
        template.setHashKeySerializer(keySerializer);
        template.setHashValueSerializer(jsonSerializer);
        template.afterPropertiesSet();
        return template;
    }

    @Bean
    @ConditionalOnProperty(name = "spring.cache.type", havingValue = "redis", matchIfMissing = true)
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        GenericJackson2JsonRedisSerializer jsonSerializer = createJsonRedisSerializer();
        StringRedisSerializer keySerializer = new StringRedisSerializer();

        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .prefixCacheNameWith(CACHE_KEY_PREFIX)
                .entryTtl(Duration.ofMinutes(5))
                .serializeKeysWith(RedisSerializationContext.SerializationPair.fromSerializer(keySerializer))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(jsonSerializer))
                .disableCachingNullValues();

        RedisFeatureProperties.TtlProperties ttl = properties.getCache().getTtl();
        Map<String, RedisCacheConfiguration> cacheConfigs = new HashMap<>();
        cacheConfigs.put(CacheNames.QUESTIONS, defaultConfig.entryTtl(ttl.getQuestions()));
        cacheConfigs.put(CacheNames.CATEGORIES, defaultConfig.entryTtl(ttl.getCategories()));
        cacheConfigs.put(CacheNames.INSTITUTES, defaultConfig.entryTtl(ttl.getInstitutes()));
        cacheConfigs.put(CacheNames.INSTITUTE_BY_ID, defaultConfig.entryTtl(ttl.getInstitutes()));
        cacheConfigs.put(CacheNames.DASHBOARD_STATS, defaultConfig.entryTtl(ttl.getDashboardStats()));

        RedisCacheManager redisCacheManager = RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(cacheConfigs)
                .transactionAware()
                .build();

        return new ResilientCacheManager(redisCacheManager);
    }

    /**
     * Wraps a Cache so that even synchronized {@code @Cacheable(sync = true)} reads
     * fall back to the underlying database loader if Redis is unavailable or fails
     * serialization/deserialization.
     */
    public static Cache wrapResilient(Cache delegate) {
        return new ResilientCache(delegate);
    }

    private static final class ResilientCacheManager implements CacheManager {
        private final CacheManager delegate;
        private final Map<String, Cache> wrappedCaches = new ConcurrentHashMap<>();

        private ResilientCacheManager(CacheManager delegate) {
            this.delegate = delegate;
        }

        @Override
        public Cache getCache(String name) {
            Cache raw = delegate.getCache(name);
            if (raw == null) {
                return null;
            }
            return wrappedCaches.computeIfAbsent(name, ignored -> new ResilientCache(raw));
        }

        @Override
        public Collection<String> getCacheNames() {
            return delegate.getCacheNames();
        }
    }

    private static final class ResilientCache implements Cache {
        private final Cache delegate;

        private ResilientCache(Cache delegate) {
            this.delegate = delegate;
        }

        @Override
        public String getName() {
            return delegate.getName();
        }

        @Override
        public Object getNativeCache() {
            return delegate.getNativeCache();
        }

        @Override
        public ValueWrapper get(Object key) {
            return delegate.get(key);
        }

        @Override
        public <T> T get(Object key, Class<T> type) {
            return delegate.get(key, type);
        }

        @Override
        public <T> T get(Object key, Callable<T> valueLoader) {
            try {
                return delegate.get(key, valueLoader);
            } catch (ValueRetrievalException ex) {
                throw ex;
            } catch (RuntimeException ex) {
                logger.warn("Redis cache synchronized GET failed [cache={}, key={}]: {}. Falling back to database.",
                        delegate.getName(), key, ex.getMessage());
                try {
                    return valueLoader.call();
                } catch (Exception loaderEx) {
                    throw new ValueRetrievalException(key, valueLoader, loaderEx);
                }
            }
        }

        @Override
        public void put(Object key, Object value) {
            delegate.put(key, value);
        }

        @Override
        public ValueWrapper putIfAbsent(Object key, Object value) {
            return delegate.putIfAbsent(key, value);
        }

        @Override
        public void evict(Object key) {
            delegate.evict(key);
        }

        @Override
        public boolean evictIfPresent(Object key) {
            return delegate.evictIfPresent(key);
        }

        @Override
        public void clear() {
            delegate.clear();
        }

        @Override
        public boolean invalidate() {
            return delegate.invalidate();
        }
    }

    /**
     * Non-security-critical caches degrade gracefully to the database when Redis is
     * unreachable or encounters serialization/timeout failures, while logging clearly.
     */
    @Override
    public CacheErrorHandler errorHandler() {
        return new CacheErrorHandler() {
            @Override
            public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
                logger.warn("Redis cache GET failed [cache={}, key={}]: {}. Falling back to database.",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
                logger.warn("Redis cache PUT failed [cache={}, key={}]: {}. Continuing without caching.",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
                logger.error("Redis cache EVICT failed [cache={}, key={}]: {}",
                        cacheName(cache), key, exception.getMessage());
            }

            @Override
            public void handleCacheClearError(RuntimeException exception, Cache cache) {
                logger.error("Redis cache CLEAR failed [cache={}]: {}",
                        cacheName(cache), exception.getMessage());
            }

            private String cacheName(Cache cache) {
                return cache != null ? cache.getName() : "unknown";
            }
        };
    }
}
