package com.interviewiq.service;

import com.interviewiq.dto.request.RegisterRequest;
import com.interviewiq.dto.response.AuthResponse;
import com.interviewiq.entity.Institute;
import com.interviewiq.entity.Role;
import com.interviewiq.entity.User;
import com.interviewiq.exception.BadRequestException;
import com.interviewiq.repository.InstituteRepository;
import com.interviewiq.repository.RefreshTokenRepository;
import com.interviewiq.repository.RoleRepository;
import com.interviewiq.repository.UserRepository;
import com.interviewiq.security.JwtTokenProvider;
import com.interviewiq.service.impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class AuthServiceRegistrationTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private InstituteRepository instituteRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @InjectMocks
    private AuthServiceImpl authService;

    private Role studentRole;
    private Institute iitDelhi;

    @BeforeEach
    void setUp() {
        studentRole = Role.builder().id(1L).name("ROLE_STUDENT").build();
        iitDelhi = Institute.builder()
                .id(10L)
                .name("Indian Institute of Technology Delhi")
                .code("IITD")
                .status("VERIFIED")
                .build();
    }

    @Test
    void register_WithValidInstituteId_BindsInstituteAndSaves() {
        RegisterRequest req = RegisterRequest.builder()
                .fullName("Aarav Sharma")
                .email("aarav@example.com")
                .password("Password@123")
                .phone("+91 9876543210")
                .role("STUDENT")
                .instituteId(10L)
                .build();

        when(userRepository.existsByEmail("aarav@example.com")).thenReturn(false);
        when(roleRepository.findByName("ROLE_STUDENT")).thenReturn(Optional.of(studentRole));
        when(instituteRepository.findById(10L)).thenReturn(Optional.of(iitDelhi));
        when(passwordEncoder.encode(any())).thenReturn("hashedPass");

        Authentication authMock = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(authMock);
        when(jwtTokenProvider.generateAccessToken(authMock)).thenReturn("access-token-123");
        when(jwtTokenProvider.getRefreshTokenExpiration()).thenReturn(604800000L);

        AuthResponse res = authService.register(req);

        assertNotNull(res);
        assertEquals("aarav@example.com", res.getEmail());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertNotNull(savedUser.getInstitute());
        assertEquals(10L, savedUser.getInstitute().getId());
        assertEquals("Indian Institute of Technology Delhi", savedUser.getEducation());
    }

    @Test
    void register_WithInvalidInstituteId_ThrowsBadRequestException() {
        RegisterRequest req = RegisterRequest.builder()
                .fullName("Rohan Verma")
                .email("rohan@example.com")
                .password("Password@123")
                .role("STUDENT")
                .instituteId(9999L) // Non-existent ID
                .build();

        when(userRepository.existsByEmail("rohan@example.com")).thenReturn(false);
        when(roleRepository.findByName("ROLE_STUDENT")).thenReturn(Optional.of(studentRole));
        when(instituteRepository.findById(9999L)).thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () -> authService.register(req));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void register_WithoutInstituteId_LegacyCompatibility_SavesStringEducation() {
        RegisterRequest req = RegisterRequest.builder()
                .fullName("Priya Patel")
                .email("priya@example.com")
                .password("Password@123")
                .role("STUDENT")
                .education("B.Tech Computer Science")
                .build();

        when(userRepository.existsByEmail("priya@example.com")).thenReturn(false);
        when(roleRepository.findByName("ROLE_STUDENT")).thenReturn(Optional.of(studentRole));
        when(passwordEncoder.encode(any())).thenReturn("hashedPass");

        Authentication authMock = mock(Authentication.class);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(authMock);
        when(jwtTokenProvider.generateAccessToken(authMock)).thenReturn("access-token-456");
        when(jwtTokenProvider.getRefreshTokenExpiration()).thenReturn(604800000L);

        AuthResponse res = authService.register(req);

        assertNotNull(res);
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User savedUser = userCaptor.getValue();

        assertNull(savedUser.getInstitute());
        assertEquals("B.Tech Computer Science", savedUser.getEducation());
    }
}
