package com.interviewiq.config;

import com.interviewiq.dto.response.CategoryResponse;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.QuestionResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.RedisSerializer;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

@DisplayName("Redis Serialization Safety Tests")
class RedisCacheSerializationTest {

    @Test
    @SuppressWarnings("unchecked")
    @DisplayName("Should serialize and deserialize cached DTO lists and maps safely without native Java serialization")
    void jsonRedisSerializer_RoundTripsCachedPayloads() {
        RedisConfig config = new RedisConfig(new RedisFeatureProperties());
        RedisTemplate<String, Object> template = config.redisTemplate(mock(RedisConnectionFactory.class));
        RedisSerializer<Object> serializer = (RedisSerializer<Object>) template.getValueSerializer();
        assertNotNull(serializer);

        ArrayList<QuestionResponse> questions = new ArrayList<>(List.of(
                QuestionResponse.builder()
                        .id(1L)
                        .questionText("Explain Redis TTL")
                        .idealAnswer("Sets automatic key expiry")
                        .category("Redis")
                        .difficulty("MEDIUM")
                        .type("TECHNICAL")
                        .build()
        ));

        byte[] qBytes = serializer.serialize(questions);
        Object qDeserialized = serializer.deserialize(qBytes);
        assertInstanceOf(List.class, qDeserialized);
        List<?> qList = (List<?>) qDeserialized;
        assertEquals(1, qList.size());
        assertInstanceOf(QuestionResponse.class, qList.get(0));
        assertEquals("Explain Redis TTL", ((QuestionResponse) qList.get(0)).getQuestionText());

        ArrayList<CategoryResponse> categories = new ArrayList<>(List.of(
                CategoryResponse.builder().id(2L).name("Java").type("TECHNICAL").build()
        ));
        Object cDeserialized = serializer.deserialize(serializer.serialize(categories));
        assertInstanceOf(CategoryResponse.class, ((List<?>) cDeserialized).get(0));

        InstituteResponse inst = InstituteResponse.builder()
                .id(10L).name("IIT Bombay").code("IITB").city("Mumbai").state("MH").country("India").build();
        Object iDeserialized = serializer.deserialize(serializer.serialize(inst));
        assertInstanceOf(InstituteResponse.class, iDeserialized);

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", 42L);
        stats.put("averageInterviewScore", 8.5);
        Object sDeserialized = serializer.deserialize(serializer.serialize(stats));
        assertInstanceOf(Map.class, sDeserialized);
        assertEquals(42L, ((Number) ((Map<?, ?>) sDeserialized).get("totalUsers")).longValue());
    }
}
