package com.interviewiq.service.impl;

import com.interviewiq.dto.request.ChangePasswordRequest;
import com.interviewiq.dto.request.LoginRequest;
import com.interviewiq.dto.request.RegisterRequest;
import com.interviewiq.dto.response.AuthResponse;
import com.interviewiq.dto.response.MessageResponse;
import com.interviewiq.entity.Institute;
import com.interviewiq.entity.RefreshToken;
import com.interviewiq.entity.Role;
import com.interviewiq.entity.User;
import com.interviewiq.exception.BadRequestException;
import com.interviewiq.exception.ResourceNotFoundException;
import com.interviewiq.exception.UnauthorizedException;
import com.interviewiq.repository.InstituteRepository;
import com.interviewiq.repository.RefreshTokenRepository;
import com.interviewiq.repository.RoleRepository;
import com.interviewiq.repository.UserRepository;
import com.interviewiq.security.JwtTokenProvider;
import com.interviewiq.security.TokenBlacklistService;
import com.interviewiq.service.AuthService;
import com.interviewiq.service.CacheInvalidationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final InstituteRepository instituteRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenBlacklistService tokenBlacklistService;
    private final CacheInvalidationService cacheInvalidationService;

    @Autowired
    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           RefreshTokenRepository refreshTokenRepository,
                           InstituteRepository instituteRepository,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtTokenProvider jwtTokenProvider,
                           TokenBlacklistService tokenBlacklistService,
                           CacheInvalidationService cacheInvalidationService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.instituteRepository = instituteRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenBlacklistService = tokenBlacklistService;
        this.cacheInvalidationService = cacheInvalidationService;
    }

    public AuthServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           RefreshTokenRepository refreshTokenRepository,
                           InstituteRepository instituteRepository,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtTokenProvider jwtTokenProvider) {
        this(userRepository, roleRepository, refreshTokenRepository, instituteRepository,
                passwordEncoder, authenticationManager, jwtTokenProvider, null, null);
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email is already registered");
        }

        Role userRole;
        if ("MENTOR".equalsIgnoreCase(request.getRole())) {
            userRole = roleRepository.findByName("ROLE_MENTOR")
                    .orElseThrow(() -> new ResourceNotFoundException("Role ROLE_MENTOR not found"));
        } else {
            userRole = roleRepository.findByName("ROLE_STUDENT")
                    .orElseThrow(() -> new ResourceNotFoundException("Role ROLE_STUDENT not found"));
        }

        Institute institute = null;
        if (request.getInstituteId() != null) {
            institute = instituteRepository.findById(request.getInstituteId())
                    .orElseThrow(() -> new BadRequestException("Invalid institute ID: " + request.getInstituteId()));
        }

        String educationText = request.getEducation();
        if ((educationText == null || educationText.isBlank()) && institute != null) {
            educationText = institute.getName();
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .roles(Set.of(userRole))
                .idCardPath(request.getIdCardPath())
                .institute(institute)
                .education(educationText)
                .enabled(true)
                .build();

        userRepository.save(user);
        if (cacheInvalidationService != null) {
            cacheInvalidationService.evictDashboardStats();
        }
        logger.info("New user registered: {}", user.getEmail());

        // Auto-login after registration
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        return buildAuthResponse(authentication, user);
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail()).orElse(null);

        if (user != null && user.getBannedUntil() != null && user.getBannedUntil().isAfter(LocalDateTime.now())) {
            throw new BadRequestException("Your account is temporarily banned due to repeated unnecessary movements. Try again after " + user.getBannedUntil());
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        if (user == null) {
            user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        }

        logger.info("User logged in: {}", user.getEmail());
        return buildAuthResponse(authentication, user);
    }

    @Override
    @Transactional
    public AuthResponse refreshToken(String refreshTokenStr) {
        RefreshToken refreshToken = refreshTokenRepository.findByTokenAndRevokedFalse(refreshTokenStr)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired refresh token"));

        if (refreshToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            refreshToken.setRevoked(true);
            refreshTokenRepository.save(refreshToken);
            throw new UnauthorizedException("Refresh token has expired. Please login again.");
        }

        User user = refreshToken.getUser();
        String newAccessToken = jwtTokenProvider.generateAccessToken(user.getEmail());

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(refreshTokenStr)
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roles(user.getRoles().stream().map(Role::getName).collect(Collectors.toList()))
                .build();
    }

    @Override
    @Transactional
    public MessageResponse logout(String refreshTokenStr) {
        return logout(refreshTokenStr, null);
    }

    @Override
    @Transactional
    public MessageResponse logout(String refreshTokenStr, String accessToken) {
        if (refreshTokenStr != null && !refreshTokenStr.isBlank()) {
            RefreshToken refreshToken = refreshTokenRepository.findByTokenAndRevokedFalse(refreshTokenStr)
                    .orElse(null);

            if (refreshToken != null) {
                refreshToken.setRevoked(true);
                refreshTokenRepository.save(refreshToken);
            }
        }

        if (tokenBlacklistService != null && accessToken != null && !accessToken.isBlank()) {
            tokenBlacklistService.blacklistToken(accessToken);
        }

        return new MessageResponse("Logged out successfully");
    }

    @Override
    @Transactional
    public MessageResponse changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        // Revoke all refresh tokens for security
        refreshTokenRepository.revokeAllByUserId(user.getId());

        logger.info("Password changed for user: {}", email);
        return new MessageResponse("Password changed successfully");
    }

    private AuthResponse buildAuthResponse(Authentication authentication, User user) {
        String accessToken = jwtTokenProvider.generateAccessToken(authentication);
        String refreshTokenStr = createRefreshToken(user);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roles(user.getRoles().stream().map(Role::getName).collect(Collectors.toList()))
                .build();
    }

    private String createRefreshToken(User user) {
        String tokenValue = UUID.randomUUID().toString();
        long expirationMs = jwtTokenProvider.getRefreshTokenExpiration();

        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(tokenValue)
                .expiryDate(LocalDateTime.now().plusSeconds(expirationMs / 1000))
                .revoked(false)
                .build();

        refreshTokenRepository.save(refreshToken);
        return tokenValue;
    }
}
