package com.interviewiq.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewiq.dto.response.ResumeDetailResponse;
import com.interviewiq.entity.Resume;
import com.interviewiq.entity.Skill;
import com.interviewiq.entity.User;
import com.interviewiq.exception.BadRequestException;
import com.interviewiq.exception.ResourceNotFoundException;
import com.interviewiq.repository.ResumeRepository;
import com.interviewiq.repository.SkillRepository;
import com.interviewiq.repository.UserRepository;
import com.interviewiq.service.impl.ResumeServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("Resume Service Unit Tests")
class ResumeServiceTest {

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SkillRepository skillRepository;

    @Mock
    private AIClientService aiClientService;

    private ObjectMapper objectMapper;
    private ResumeServiceImpl resumeService;

    private User testUser;
    private Resume testResume;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        resumeService = new ResumeServiceImpl(
                resumeRepository,
                userRepository,
                skillRepository,
                aiClientService,
                objectMapper,
                "./uploads/resumes"
        );

        testUser = User.builder()
                .id(1L)
                .email("candidate@example.com")
                .fullName("Test Candidate")
                .build();

        Skill javaSkill = Skill.builder().id(10L).name("Java").category("Backend").build();
        Skill springSkill = Skill.builder().id(11L).name("Spring Boot").category("Backend").build();

        testResume = Resume.builder()
                .id(100L)
                .user(testUser)
                .fileName("test_resume.pdf")
                .filePath("./uploads/resumes/dummy.pdf")
                .resumeScore(88)
                .atsScore(92)
                .recruiterScore(85)
                .technicalDepthScore(84)
                .interviewReadinessScore(89)
                .skills(new HashSet<>(Arrays.asList(javaSkill, springSkill)))
                .improvementSuggestions("[{\"priority\":\"medium\",\"title\":\"Add Docker\",\"description\":\"Add containerization.\"}]")
                .finalResumeContent("# TEST CANDIDATE\n## SKILLS\n- Java, Spring Boot")
                .build();
    }

    @Test
    @DisplayName("Should successfully retrieve resume by ID for authenticated owner")
    void testGetResumeByIdSuccess() {
        when(resumeRepository.findById(100L)).thenReturn(Optional.of(testResume));

        ResumeDetailResponse response = resumeService.getResumeById(100L, 1L);

        assertNotNull(response);
        assertEquals(100L, response.getId());
        assertEquals("test_resume.pdf", response.getFileName());
        assertEquals(88, response.getResumeScore());
        assertEquals(2, response.getSkills().size());
        verify(resumeRepository, times(1)).findById(100L);
    }

    @Test
    @DisplayName("Should throw BadRequestException if user attempts to access another user's resume")
    void testGetResumeByIdUnauthorized() {
        when(resumeRepository.findById(100L)).thenReturn(Optional.of(testResume));

        // Request with different user ID 999L
        assertThrows(BadRequestException.class, () -> {
            resumeService.getResumeById(100L, 999L);
        });
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when resume ID does not exist")
    void testGetResumeByIdNotFound() {
        when(resumeRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> {
            resumeService.getResumeById(999L, 1L);
        });
    }

    @Test
    @DisplayName("Should return latest resume for user when available")
    void testGetLatestResume() {
        when(resumeRepository.findByUserIdOrderByUploadedAtDesc(1L))
                .thenReturn(Collections.singletonList(testResume));

        ResumeDetailResponse response = resumeService.getLatestResume(1L);

        assertNotNull(response);
        assertEquals(100L, response.getId());
        assertEquals(88, response.getResumeScore());
        assertEquals(1, response.getSuggestions().size());
    }
}
