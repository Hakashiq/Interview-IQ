package com.interviewiq.config;

import com.interviewiq.dto.response.CategoryResponse;
import com.interviewiq.entity.Category;
import com.interviewiq.repository.CategoryRepository;
import com.interviewiq.repository.QuestionRepository;
import com.interviewiq.service.QuestionService;
import com.interviewiq.service.impl.QuestionServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringJUnitConfig(classes = CacheResilienceTest.TestConfig.class)
@DisplayName("Cache Failure Graceful Degradation Tests")
class CacheResilienceTest {

    @Configuration
    @EnableCaching
    @Import(QuestionServiceImpl.class)
    static class TestConfig implements org.springframework.cache.annotation.CachingConfigurer {
        @Bean
        @Override
        public CacheManager cacheManager() {
            Cache failingCache = mock(Cache.class);
            when(failingCache.getName()).thenReturn(CacheNames.CATEGORIES);
            when(failingCache.get(any())).thenThrow(new RedisConnectionFailureException("Redis timeout"));
            when(failingCache.get(any(), any(java.util.concurrent.Callable.class)))
                    .thenThrow(new RedisConnectionFailureException("Redis timeout"));
            doThrow(new RedisConnectionFailureException("Redis write timeout"))
                    .when(failingCache).put(any(), any());

            SimpleCacheManager manager = new SimpleCacheManager();
            manager.setCaches(List.of(RedisConfig.wrapResilient(failingCache)));
            return manager;
        }

        @Bean
        @Override
        public CacheErrorHandler errorHandler() {
            return new RedisConfig(new RedisFeatureProperties()).errorHandler();
        }
    }

    @MockBean
    private QuestionRepository questionRepository;

    @MockBean
    private CategoryRepository categoryRepository;

    @Autowired
    private QuestionService questionService;

    @Test
    @DisplayName("Should fall back to database cleanly when Redis cache read/write fails")
    void getCategories_WhenCacheFails_FallsBackToDatabase() {
        when(categoryRepository.findAll()).thenReturn(List.of(
                Category.builder().id(1L).name("Java").type("TECHNICAL").build()
        ));

        List<CategoryResponse> categories = questionService.getCategories();

        assertEquals(1, categories.size());
        assertEquals("Java", categories.get(0).getName());
        verify(categoryRepository, times(1)).findAll();
    }
}
