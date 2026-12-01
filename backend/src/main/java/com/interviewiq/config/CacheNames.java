package com.interviewiq.config;

/**
 * Centralized Spring Cache names used across InterviewIQ services.
 */
public final class CacheNames {

    public static final String QUESTIONS = "questions";
    public static final String CATEGORIES = "categories";
    public static final String INSTITUTES = "institutes";
    public static final String INSTITUTE_BY_ID = "instituteById";
    public static final String DASHBOARD_STATS = "dashboardStats";

    private CacheNames() {
    }
}
