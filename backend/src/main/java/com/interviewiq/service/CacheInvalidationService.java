package com.interviewiq.service;

import com.interviewiq.config.CacheNames;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

/**
 * Coordinates safe cache invalidation across services when underlying entities change.
 */
@Service
public class CacheInvalidationService {

    private static final Logger logger = LoggerFactory.getLogger(CacheInvalidationService.class);

    private final ObjectProvider<CacheManager> cacheManagerProvider;

    public CacheInvalidationService(ObjectProvider<CacheManager> cacheManagerProvider) {
        this.cacheManagerProvider = cacheManagerProvider;
    }

    public void evictQuestions() {
        clearCache(CacheNames.QUESTIONS);
    }

    public void evictCategories() {
        clearCache(CacheNames.CATEGORIES);
    }

    public void evictInstitutes() {
        clearCache(CacheNames.INSTITUTES);
        clearCache(CacheNames.INSTITUTE_BY_ID);
    }

    public void evictInstituteById(Long id) {
        clearCache(CacheNames.INSTITUTES);
        if (id != null) {
            evictKey(CacheNames.INSTITUTE_BY_ID, id);
        }
    }

    public void evictDashboardStats() {
        clearCache(CacheNames.DASHBOARD_STATS);
    }

    private void clearCache(String cacheName) {
        CacheManager manager = cacheManagerProvider.getIfAvailable();
        if (manager == null) {
            return;
        }
        try {
            Cache cache = manager.getCache(cacheName);
            if (cache != null) {
                cache.clear();
                logger.debug("Cleared cache: {}", cacheName);
            }
        } catch (Exception ex) {
            logger.warn("Failed to clear cache '{}': {}", cacheName, ex.getMessage());
        }
    }

    private void evictKey(String cacheName, Object key) {
        CacheManager manager = cacheManagerProvider.getIfAvailable();
        if (manager == null) {
            return;
        }
        try {
            Cache cache = manager.getCache(cacheName);
            if (cache != null) {
                cache.evict(key);
                logger.debug("Evicted key '{}' from cache '{}'", key, cacheName);
            }
        } catch (Exception ex) {
            logger.warn("Failed to evict key '{}' from cache '{}': {}", key, cacheName, ex.getMessage());
        }
    }
}
