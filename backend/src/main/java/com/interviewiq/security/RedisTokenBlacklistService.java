package com.interviewiq.security;

import com.interviewiq.config.RedisFeatureProperties;
import com.interviewiq.exception.TokenRevocationCheckException;
import io.jsonwebtoken.JwtException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.HexFormat;

/**
 * Redis-backed JWT access-token blacklist storing SHA-256 token fingerprints
 * with TTL matching each token's remaining validity period.
 */
@Service
public class RedisTokenBlacklistService implements TokenBlacklistService {

    private static final Logger logger = LoggerFactory.getLogger(RedisTokenBlacklistService.class);
    private static final String KEY_PREFIX = "interviewiq:jwt:blacklist:";

    private final ObjectProvider<StringRedisTemplate> redisTemplateProvider;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisFeatureProperties properties;

    public RedisTokenBlacklistService(ObjectProvider<StringRedisTemplate> redisTemplateProvider,
                                      JwtTokenProvider jwtTokenProvider,
                                      RedisFeatureProperties properties) {
        this.redisTemplateProvider = redisTemplateProvider;
        this.jwtTokenProvider = jwtTokenProvider;
        this.properties = properties;
    }

    @Override
    public void blacklistToken(String accessToken) {
        if (!properties.getSecurity().getJwt().isBlacklistEnabled()) {
            return;
        }
        if (accessToken == null || accessToken.isBlank()) {
            return;
        }

        Date expiration;
        try {
            expiration = jwtTokenProvider.getExpirationDateFromToken(accessToken);
        } catch (JwtException | IllegalArgumentException ex) {
            logger.debug("Skipping blacklist for invalid or already-expired access token");
            return;
        }

        if (expiration == null) {
            return;
        }

        Duration remainingTtl = Duration.between(Instant.now(), expiration.toInstant());
        if (remainingTtl.isNegative() || remainingTtl.isZero()) {
            logger.debug("Access token already expired; skipping blacklist write");
            return;
        }

        String fingerprint = sha256Hex(accessToken);
        String key = KEY_PREFIX + fingerprint;

        StringRedisTemplate redisTemplate = redisTemplateProvider.getIfAvailable();
        if (redisTemplate == null) {
            handleRedisFailure("StringRedisTemplate unavailable while blacklisting token", null, fingerprint);
            return;
        }

        try {
            redisTemplate.opsForValue().set(key, "revoked", remainingTtl);
            logger.info("Blacklisted access token fingerprint={}... with ttl={}s",
                    shortFingerprint(fingerprint), remainingTtl.getSeconds());
        } catch (Exception ex) {
            handleRedisFailure("Failed to store JWT blacklist entry in Redis", ex, fingerprint);
        }
    }

    @Override
    public boolean isBlacklisted(String accessToken) {
        if (!properties.getSecurity().getJwt().isBlacklistEnabled()) {
            return false;
        }
        if (accessToken == null || accessToken.isBlank()) {
            return false;
        }

        String fingerprint = sha256Hex(accessToken);
        String key = KEY_PREFIX + fingerprint;

        StringRedisTemplate redisTemplate = redisTemplateProvider.getIfAvailable();
        if (redisTemplate == null) {
            handleRedisFailure("StringRedisTemplate unavailable during JWT blacklist lookup", null, fingerprint);
            return false;
        }

        try {
            return Boolean.TRUE.equals(redisTemplate.hasKey(key));
        } catch (Exception ex) {
            handleRedisFailure("Redis error during JWT blacklist lookup", ex, fingerprint);
            return false;
        }
    }

    private void handleRedisFailure(String reason, Exception ex, String fingerprint) {
        String fpShort = shortFingerprint(fingerprint);
        if (ex != null) {
            logger.error("{} [fingerprint={}...]: {}", reason, fpShort, ex.getMessage());
        } else {
            logger.error("{} [fingerprint={}...]", reason, fpShort);
        }

        if (properties.getSecurity().getJwt().isBlacklistFailClosed()) {
            throw new TokenRevocationCheckException(
                    "Unable to verify token revocation status; failing closed", ex);
        }
    }

    public static String sha256Hex(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm not available", ex);
        }
    }

    private static String shortFingerprint(String fingerprint) {
        return fingerprint.length() >= 8 ? fingerprint.substring(0, 8) : fingerprint;
    }
}
