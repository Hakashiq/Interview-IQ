package com.interviewiq.service.impl;

import com.interviewiq.config.CacheNames;
import com.interviewiq.dto.response.CategoryResponse;
import com.interviewiq.dto.response.QuestionResponse;
import com.interviewiq.entity.Category;
import com.interviewiq.entity.Question;
import com.interviewiq.repository.CategoryRepository;
import com.interviewiq.repository.QuestionRepository;
import com.interviewiq.service.QuestionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class QuestionServiceImpl implements QuestionService {

    private static final Logger logger = LoggerFactory.getLogger(QuestionServiceImpl.class);

    private final QuestionRepository questionRepository;
    private final CategoryRepository categoryRepository;

    public QuestionServiceImpl(QuestionRepository questionRepository,
                               CategoryRepository categoryRepository) {
        this.questionRepository = questionRepository;
        this.categoryRepository = categoryRepository;
    }

    public static String buildCacheKey(String category, String difficulty) {
        String normalizedCategory = (category == null || category.isBlank())
                ? "all"
                : category.trim().toLowerCase();
        String normalizedDifficulty = (difficulty == null || difficulty.isBlank())
                ? "ALL"
                : difficulty.trim().toUpperCase();
        return normalizedCategory + ":" + normalizedDifficulty;
    }

    @Override
    @Cacheable(
            value = CacheNames.QUESTIONS,
            key = "T(com.interviewiq.service.impl.QuestionServiceImpl).buildCacheKey(#category, #difficulty)",
            sync = true
    )
    @Transactional(readOnly = true)
    public List<QuestionResponse> getQuestions(String category, String difficulty) {
        logger.debug("Loading questions from database for category={}, difficulty={}", category, difficulty);
        List<Question> questions;

        if (category != null && !category.isBlank() && difficulty != null && !difficulty.isBlank()) {
            Category cat = categoryRepository.findByNameIgnoreCase(category.trim()).orElse(null);
            if (cat == null) {
                return new ArrayList<>();
            }
            questions = questionRepository.findByCategoryAndDifficulty(cat, difficulty.trim().toUpperCase());
        } else if (category != null && !category.isBlank()) {
            Category cat = categoryRepository.findByNameIgnoreCase(category.trim()).orElse(null);
            if (cat == null) {
                return new ArrayList<>();
            }
            questions = questionRepository.findByCategoryNameIn(List.of(cat.getName()));
        } else if (difficulty != null && !difficulty.isBlank()) {
            String targetDifficulty = difficulty.trim();
            questions = questionRepository.findAll().stream()
                    .filter(q -> targetDifficulty.equalsIgnoreCase(q.getDifficulty()))
                    .collect(Collectors.toList());
        } else {
            questions = questionRepository.findAll();
        }

        return questions.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @Override
    @Cacheable(value = CacheNames.CATEGORIES, key = "'all'", sync = true)
    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategories() {
        logger.debug("Loading categories from database");
        return categoryRepository.findAll().stream()
                .map(cat -> CategoryResponse.builder()
                        .id(cat.getId())
                        .name(cat.getName())
                        .type(cat.getType())
                        .build())
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private QuestionResponse mapToResponse(Question question) {
        return QuestionResponse.builder()
                .id(question.getId())
                .questionText(question.getQuestionText())
                .idealAnswer(question.getIdealAnswer())
                .category(question.getCategory().getName())
                .difficulty(question.getDifficulty())
                .type(question.getType())
                .build();
    }
}
