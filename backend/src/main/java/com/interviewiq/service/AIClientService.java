package com.interviewiq.service;

import java.util.List;
import java.util.Map;

public interface AIClientService {

    Map<String, Object> parseResume(byte[] fileContent, String fileType);

    Map<String, Object> scoreResume(String text, List<String> skills);

    List<String> extractSkills(String text);

    List<Map<String, Object>> generateQuestions(List<String> skills, String jobRole, String difficulty, int count);

    Map<String, Object> evaluateAnswer(String question, String idealAnswer, String studentAnswer, String category);

    Map<String, Object> generateRecommendations(List<String> userSkills, List<Map<String, Object>> interviewScores, List<String> weakTopics);
}
