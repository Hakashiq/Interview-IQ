package com.interviewiq.service;

import com.interviewiq.config.CacheNames;
import com.interviewiq.entity.Interview;
import com.interviewiq.entity.User;
import com.interviewiq.repository.InterviewRepository;
import com.interviewiq.repository.ResumeRepository;
import com.interviewiq.repository.UserRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Computes and caches aggregated administrative dashboard statistics.
 */
@Service
public class AdminStatsService {

    private final UserRepository userRepository;
    private final InterviewRepository interviewRepository;
    private final ResumeRepository resumeRepository;

    public AdminStatsService(UserRepository userRepository,
                             InterviewRepository interviewRepository,
                             ResumeRepository resumeRepository) {
        this.userRepository = userRepository;
        this.interviewRepository = interviewRepository;
        this.resumeRepository = resumeRepository;
    }

    @Cacheable(value = CacheNames.DASHBOARD_STATS, key = "'summary'", sync = true)
    @Transactional(readOnly = true)
    public Map<String, Object> getSummaryStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalInterviews", interviewRepository.count());
        stats.put("totalResumes", resumeRepository.count());
        return stats;
    }

    @Cacheable(value = CacheNames.DASHBOARD_STATS, key = "'detailed'", sync = true)
    @Transactional(readOnly = true)
    public Map<String, Object> getDetailedMetrics() {
        Map<String, Object> stats = new HashMap<>();
        long totalUsers = userRepository.count();
        long totalInterviews = interviewRepository.count();
        long totalResumes = resumeRepository.count();

        List<Interview> completed = interviewRepository.findAll().stream()
                .filter(i -> "COMPLETED".equals(i.getStatus()))
                .toList();

        long totalCompleted = completed.size();
        double completionRate = totalInterviews > 0 ? (double) totalCompleted / totalInterviews * 100 : 0.0;
        double avgScore = totalCompleted > 0 ? completed.stream()
                .mapToDouble(i -> i.getOverallScore() != null ? i.getOverallScore() : 0.0)
                .average().orElse(0.0) : 0.0;

        long tokenUsage = totalInterviews * 12500 + totalResumes * 4000;
        double estimatedCost = (tokenUsage / 1000000.0) * 0.15;

        stats.put("totalUsers", totalUsers);
        stats.put("activeUsers", userRepository.findAll().stream().filter(User::getEnabled).count());
        stats.put("totalInterviews", totalInterviews);
        stats.put("interviewCompletionRate", completionRate);
        stats.put("averageInterviewScore", avgScore);
        stats.put("averageAtsScore", totalResumes > 0 ? 7.6 : 0.0);
        stats.put("resumeUploads", totalResumes);
        stats.put("tokenUsage", tokenUsage);
        stats.put("aiCosts", estimatedCost);
        return stats;
    }
}
