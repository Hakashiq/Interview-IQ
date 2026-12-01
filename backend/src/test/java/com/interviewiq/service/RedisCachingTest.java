package com.interviewiq.service;

import com.interviewiq.config.CacheNames;
import com.interviewiq.config.RedisConfig;
import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.dto.response.CategoryResponse;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.QuestionResponse;
import com.interviewiq.entity.Category;
import com.interviewiq.entity.Institute;
import com.interviewiq.entity.Interview;
import com.interviewiq.entity.Question;
import com.interviewiq.repository.*;
import com.interviewiq.service.impl.InstituteServiceImpl;
import com.interviewiq.service.impl.QuestionServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SpringJUnitConfig(classes = RedisCachingTest.TestConfig.class)
@DisplayName("Spring Cache & Invalidation Behavior Tests")
class RedisCachingTest {

    @Configuration
    @EnableCaching
    @Import({QuestionServiceImpl.class, InstituteServiceImpl.class, AdminStatsService.class, CacheInvalidationService.class})
    static class TestConfig {
        @Bean
        CacheManager cacheManager() {
            return new ConcurrentMapCacheManager(
                    CacheNames.QUESTIONS,
                    CacheNames.CATEGORIES,
                    CacheNames.INSTITUTES,
                    CacheNames.INSTITUTE_BY_ID,
                    CacheNames.DASHBOARD_STATS
            );
        }

        @Bean
        org.springframework.cache.interceptor.CacheErrorHandler cacheErrorHandler() {
            return new RedisConfig(new RedisFeatureProperties()).errorHandler();
        }

        @Bean
        com.fasterxml.jackson.databind.ObjectMapper objectMapper() {
            return new com.fasterxml.jackson.databind.ObjectMapper();
        }
    }

    @MockBean
    private QuestionRepository questionRepository;

    @MockBean
    private CategoryRepository categoryRepository;

    @MockBean
    private InstituteRepository instituteRepository;

    @MockBean
    private InstituteRequestRepository instituteRequestRepository;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private InterviewRepository interviewRepository;

    @MockBean
    private ResumeRepository resumeRepository;

    @Autowired
    private QuestionService questionService;

    @Autowired
    private InstituteService instituteService;

    @Autowired
    private AdminStatsService adminStatsService;

    @Autowired
    private CacheInvalidationService cacheInvalidationService;

    @Autowired
    private CacheManager cacheManager;

    @BeforeEach
    void clearCaches() {
        cacheManager.getCacheNames().forEach(name -> {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });
    }

    @Test
    @DisplayName("Questions cache hits DB once per filter combination and isolates different filters")
    void getQuestions_CachesByFilterKeyAndEvictsOnInvalidation() {
        Category javaCat = Category.builder().id(1L).name("Java").type("TECHNICAL").build();
        Question qEasy = Question.builder().id(10L).category(javaCat).questionText("Easy Q")
                .idealAnswer("A").difficulty("EASY").type("TECHNICAL").build();
        Question qHard = Question.builder().id(11L).category(javaCat).questionText("Hard Q")
                .idealAnswer("A").difficulty("HARD").type("TECHNICAL").build();

        when(categoryRepository.findByNameIgnoreCase("Java")).thenReturn(Optional.of(javaCat));
        when(categoryRepository.findByNameIgnoreCase("java")).thenReturn(Optional.of(javaCat));
        when(questionRepository.findByCategoryAndDifficulty(javaCat, "EASY")).thenReturn(List.of(qEasy));
        when(questionRepository.findByCategoryAndDifficulty(javaCat, "HARD")).thenReturn(List.of(qHard));

        // First call -> DB (lowercase category matches case-insensitively and populates normalized cache key)
        List<QuestionResponse> easyFirst = questionService.getQuestions("java", "EASY");
        // Second call with different casing -> cache hit on shared normalized key
        List<QuestionResponse> easySecond = questionService.getQuestions("Java", "EASY");
        // Different filter -> separate cache entry
        List<QuestionResponse> hardFirst = questionService.getQuestions("Java", "HARD");

        assertEquals(1, easyFirst.size());
        assertEquals("Easy Q", easySecond.get(0).getQuestionText());
        assertEquals("Hard Q", hardFirst.get(0).getQuestionText());

        verify(questionRepository, times(1)).findByCategoryAndDifficulty(javaCat, "EASY");
        verify(questionRepository, times(1)).findByCategoryAndDifficulty(javaCat, "HARD");

        // Update underlying data + evict
        Question qEasyUpdated = Question.builder().id(10L).category(javaCat).questionText("Updated Easy Q")
                .idealAnswer("A").difficulty("EASY").type("TECHNICAL").build();
        when(questionRepository.findByCategoryAndDifficulty(javaCat, "EASY")).thenReturn(List.of(qEasyUpdated));

        cacheInvalidationService.evictQuestions();
        List<QuestionResponse> easyAfterEvict = questionService.getQuestions("Java", "EASY");

        assertEquals("Updated Easy Q", easyAfterEvict.get(0).getQuestionText());
        verify(questionRepository, times(2)).findByCategoryAndDifficulty(javaCat, "EASY");
    }

    @Test
    @DisplayName("Categories cache serves subsequent requests from cache and refreshes after eviction")
    void getCategories_CachesAndInvalidates() {
        when(categoryRepository.findAll()).thenReturn(List.of(
                Category.builder().id(1L).name("Java").type("TECHNICAL").build()
        ));

        List<CategoryResponse> first = questionService.getCategories();
        List<CategoryResponse> second = questionService.getCategories();

        assertEquals(1, first.size());
        assertEquals(1, second.size());
        verify(categoryRepository, times(1)).findAll();

        when(categoryRepository.findAll()).thenReturn(List.of(
                Category.builder().id(1L).name("Java").type("TECHNICAL").build(),
                Category.builder().id(2L).name("Redis").type("TECHNICAL").build()
        ));
        cacheInvalidationService.evictCategories();

        List<CategoryResponse> refreshed = questionService.getCategories();
        assertEquals(2, refreshed.size());
        verify(categoryRepository, times(2)).findAll();
    }

    @Test
    @DisplayName("Institutes search and lookup use cache and evict on invalidation")
    void institutes_CachesSearchAndLookup() {
        Institute inst = Institute.builder().id(1L).name("XQV9 Institute").code("XQV9").city("Mumbai").country("India").build();
        when(instituteRepository.searchByNameOrCode(eq("xqv9"), any(Pageable.class))).thenReturn(List.of(inst));
        when(instituteRepository.findById(1L)).thenReturn(Optional.of(inst));

        List<InstituteResponse> search1 = instituteService.searchInstitutes("XQV9");
        List<InstituteResponse> search2 = instituteService.searchInstitutes(" xqv9 ");
        assertEquals(1, search1.size());
        assertEquals("XQV9 Institute", search2.get(0).getName());
        verify(instituteRepository, times(1)).searchByNameOrCode(eq("xqv9"), any(Pageable.class));

        InstituteResponse byId1 = instituteService.getInstituteById(1L);
        InstituteResponse byId2 = instituteService.getInstituteById(1L);
        assertEquals("XQV9", byId1.getCode());
        assertEquals("XQV9", byId2.getCode());
        verify(instituteRepository, times(1)).findById(1L);

        cacheInvalidationService.evictInstituteById(1L);
        instituteService.getInstituteById(1L);
        verify(instituteRepository, times(2)).findById(1L);
    }

    @Test
    @DisplayName("Dashboard stats cache metrics and refresh on underlying mutation invalidation")
    void dashboardStats_CachesAndInvalidates() {
        when(userRepository.count()).thenReturn(10L);
        when(interviewRepository.count()).thenReturn(4L);
        when(resumeRepository.count()).thenReturn(3L);
        when(interviewRepository.findAll()).thenReturn(List.of(
                Interview.builder().id(1L).status("COMPLETED").overallScore(8).build()
        ));

        Map<String, Object> summary1 = adminStatsService.getSummaryStats();
        Map<String, Object> summary2 = adminStatsService.getSummaryStats();
        assertEquals(10L, summary1.get("totalUsers"));
        assertEquals(10L, summary2.get("totalUsers"));
        verify(userRepository, times(1)).count();

        when(userRepository.count()).thenReturn(11L);
        cacheInvalidationService.evictDashboardStats();

        Map<String, Object> refreshed = adminStatsService.getSummaryStats();
        assertEquals(11L, refreshed.get("totalUsers"));
        verify(userRepository, times(2)).count();
    }
}
