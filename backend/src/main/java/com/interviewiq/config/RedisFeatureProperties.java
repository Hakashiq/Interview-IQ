package com.interviewiq.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Externalized configuration properties for Redis caching, JWT revocation,
 * and distributed rate limiting.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class RedisFeatureProperties {

    private CacheProperties cache = new CacheProperties();
    private SecurityProperties security = new SecurityProperties();
    private RateLimitProperties rateLimit = new RateLimitProperties();

    @Getter
    @Setter
    public static class CacheProperties {
        private TtlProperties ttl = new TtlProperties();
    }

    @Getter
    @Setter
    public static class TtlProperties {
        private Duration questions = Duration.ofMinutes(30);
        private Duration categories = Duration.ofMinutes(30);
        private Duration institutes = Duration.ofMinutes(15);
        private Duration dashboardStats = Duration.ofMinutes(5);
    }

    @Getter
    @Setter
    public static class SecurityProperties {
        private JwtBlacklistProperties jwt = new JwtBlacklistProperties();
    }

    @Getter
    @Setter
    public static class JwtBlacklistProperties {
        private boolean blacklistEnabled = true;
        private boolean blacklistFailClosed = true;
    }

    @Getter
    @Setter
    public static class RateLimitProperties {
        private boolean enabled = true;
        private boolean failClosed = true;
        private boolean trustForwardedHeaders = false;
        private Map<String, RuleProperties> rules = new LinkedHashMap<>();

        public RuleProperties getRuleOrDefault(String name, int defaultMax, long defaultWindowSeconds) {
            RuleProperties rule = rules.get(name);
            if (rule == null) {
                RuleProperties fallback = new RuleProperties();
                fallback.setMaxRequests(defaultMax);
                fallback.setWindowSeconds(defaultWindowSeconds);
                return fallback;
            }
            return rule;
        }
    }

    @Getter
    @Setter
    public static class RuleProperties {
        private int maxRequests = 10;
        private long windowSeconds = 60;
    }
}
