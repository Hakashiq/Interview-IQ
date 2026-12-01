package com.interviewiq.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.exception.RateLimitUnavailableException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Enforces Redis-backed distributed rate limits on sensitive authentication and expensive AI endpoints.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(RateLimitFilter.class);
    private static final Pattern SUBMIT_ANSWER_PATTERN = Pattern.compile("^/api/interviews/[^/]+/submit-answer$");

    private final RateLimitService rateLimitService;
    private final RedisFeatureProperties properties;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public RateLimitFilter(RateLimitService rateLimitService, RedisFeatureProperties properties) {
        this.rateLimitService = rateLimitService;
        this.properties = properties;
    }

    private record RuleMatch(String ruleName, boolean preferUserKey, int defaultMax, long defaultWindowSeconds) {
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (!properties.getRateLimit().isEnabled() || HttpMethod.OPTIONS.matches(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = resolveRequestPath(request);
        RuleMatch match = resolveRule(request.getMethod(), path);
        if (match == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String subjectKey = resolveSubjectKey(request, match.preferUserKey());

        try {
            RateLimitResult result = rateLimitService.consume(
                    match.ruleName(), subjectKey, match.defaultMax(), match.defaultWindowSeconds());

            response.setHeader("X-RateLimit-Limit", String.valueOf(result.limit()));
            response.setHeader("X-RateLimit-Remaining", String.valueOf(result.remaining()));

            if (!result.allowed()) {
                long retryAfter = Math.max(1L, result.retryAfterSeconds());
                response.setHeader("Retry-After", String.valueOf(retryAfter));
                logger.warn("Rate limit exceeded [rule={}, subject={}, path={}]",
                        match.ruleName(), subjectKey, path);
                writeErrorResponse(
                        response,
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Too Many Requests",
                        "Rate limit exceeded. Please retry after " + retryAfter + " seconds.",
                        path
                );
                return;
            }
        } catch (RateLimitUnavailableException ex) {
            logger.error("Failing closed on rate limit check [rule={}, path={}]: {}",
                    match.ruleName(), path, ex.getMessage());
            writeErrorResponse(
                    response,
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Service Unavailable",
                    "Rate limiting service temporarily unavailable. Please try again shortly.",
                    path
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveRequestPath(HttpServletRequest request) {
        String servletPath = request.getServletPath();
        if (StringUtils.hasText(servletPath)) {
            return servletPath;
        }
        String requestUri = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (StringUtils.hasText(contextPath) && requestUri != null && requestUri.startsWith(contextPath)) {
            return requestUri.substring(contextPath.length());
        }
        return requestUri;
    }

    private RuleMatch resolveRule(String method, String path) {
        if (path == null) {
            return null;
        }

        if (HttpMethod.POST.matches(method)) {
            if ("/api/auth/login".equals(path)) {
                return new RuleMatch("login", false, 10, 60);
            }
            if ("/api/auth/register".equals(path)) {
                return new RuleMatch("register", false, 5, 300);
            }
            if ("/api/auth/register/id-card".equals(path)) {
                return new RuleMatch("id-card-upload", false, 10, 300);
            }
            if ("/api/auth/refresh".equals(path)) {
                return new RuleMatch("refresh", false, 20, 60);
            }
            if ("/api/institutes/request".equals(path)) {
                return new RuleMatch("institute-request", false, 5, 300);
            }
            if ("/api/interviews/start".equals(path) || "/api/interviews/schedule".equals(path)) {
                return new RuleMatch("interview-start", true, 10, 60);
            }
            if (SUBMIT_ANSWER_PATTERN.matcher(path).matches()) {
                return new RuleMatch("answer-evaluate", true, 30, 60);
            }
            if ("/api/resumes/upload".equals(path) || "/api/resumes/latest/reanalyze".equals(path)) {
                return new RuleMatch("resume-analysis", true, 10, 300);
            }
            if ("/api/recommendations/generate".equals(path)) {
                return new RuleMatch("recommendations", true, 10, 300);
            }
        } else if (HttpMethod.PUT.matches(method) && "/api/auth/change-password".equals(path)) {
            return new RuleMatch("change-password", true, 5, 300);
        }

        return null;
    }

    private String resolveSubjectKey(HttpServletRequest request, boolean preferUserKey) {
        if (preferUserKey) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()
                    && !(auth instanceof AnonymousAuthenticationToken)
                    && StringUtils.hasText(auth.getName())) {
                return "user:" + auth.getName().toLowerCase();
            }
        }
        return "ip:" + extractClientIp(request);
    }

    private String extractClientIp(HttpServletRequest request) {
        if (properties.getRateLimit().isTrustForwardedHeaders()) {
            String xff = request.getHeader("X-Forwarded-For");
            if (StringUtils.hasText(xff)) {
                String first = xff.split(",")[0].trim();
                if (StringUtils.hasText(first)) {
                    return first;
                }
            }
            String realIp = request.getHeader("X-Real-IP");
            if (StringUtils.hasText(realIp)) {
                return realIp.trim();
            }
        }
        return StringUtils.hasText(request.getRemoteAddr()) ? request.getRemoteAddr() : "unknown";
    }

    private void writeErrorResponse(HttpServletResponse response,
                                    HttpStatus status,
                                    String error,
                                    String message,
                                    String path) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);

        Map<String, Object> body = new HashMap<>();
        body.put("status", status.value());
        body.put("error", error);
        body.put("message", message);
        body.put("path", path);
        body.put("timestamp", LocalDateTime.now().toString());

        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
