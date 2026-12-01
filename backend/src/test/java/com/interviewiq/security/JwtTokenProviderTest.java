package com.interviewiq.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("JWT Token Provider Unit Tests")
class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;
    private final String testSecret = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970337336763979244226452948404D6351655468576D5A7134743777217A25432A46";

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(jwtTokenProvider, "jwtSecret", testSecret);
        ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", 3600000L); // 1 hour
        ReflectionTestUtils.setField(jwtTokenProvider, "refreshTokenExpiration", 86400000L); // 24 hours
    }

    @Test
    @DisplayName("Should generate valid access token for email subject")
    void testGenerateAccessToken() {
        String email = "candidate@example.com";
        String token = jwtTokenProvider.generateAccessToken(email);

        assertNotNull(token);
        assertTrue(token.length() > 20);
        assertTrue(jwtTokenProvider.validateToken(token));
        assertEquals(email, jwtTokenProvider.getEmailFromToken(token));
    }

    @Test
    @DisplayName("Should reject malformed or tampered token")
    void testValidateMalformedToken() {
        String invalidToken = "eyJhbGciOiJIUzUxMiJ9.tampered.token";
        assertFalse(jwtTokenProvider.validateToken(invalidToken));
    }

    @Test
    @DisplayName("Should reject expired token")
    void testValidateExpiredToken() {
        // Set expiration to negative value (already expired)
        ReflectionTestUtils.setField(jwtTokenProvider, "accessTokenExpiration", -1000L);
        String expiredToken = jwtTokenProvider.generateAccessToken("expired@example.com");

        assertFalse(jwtTokenProvider.validateToken(expiredToken));
    }

    @Test
    @DisplayName("Should extract future expiration date from valid access token")
    void testGetExpirationDateFromToken() {
        String token = jwtTokenProvider.generateAccessToken("candidate@example.com");
        java.util.Date expiration = jwtTokenProvider.getExpirationDateFromToken(token);

        assertNotNull(expiration);
        assertTrue(expiration.after(new java.util.Date()));
    }
}
