package com.interviewiq.service;

import com.interviewiq.dto.request.CreateInstituteRequest;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.MessageResponse;
import com.interviewiq.entity.Institute;
import com.interviewiq.entity.InstituteRequest;
import com.interviewiq.exception.BadRequestException;
import com.interviewiq.exception.ResourceNotFoundException;
import com.interviewiq.repository.InstituteRepository;
import com.interviewiq.repository.InstituteRequestRepository;
import com.interviewiq.service.impl.InstituteServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class InstituteServiceTest {

    @Mock
    private InstituteRepository instituteRepository;

    @Mock
    private InstituteRequestRepository instituteRequestRepository;

    @InjectMocks
    private InstituteServiceImpl instituteService;

    private Institute iitBombay;
    private Institute stanford;

    @BeforeEach
    void setUp() {
        iitBombay = Institute.builder()
                .id(1L)
                .name("Indian Institute of Technology Bombay")
                .code("IITB")
                .city("Mumbai")
                .state("Maharashtra")
                .country("India")
                .status("VERIFIED")
                .build();

        stanford = Institute.builder()
                .id(2L)
                .name("Stanford University")
                .code("STANFORD")
                .city("Stanford")
                .state("California")
                .country("United States")
                .status("VERIFIED")
                .build();
    }

    @Test
    void searchInstitutes_TooShort_ReturnsEmptyList() {
        // Characters < 2 should not trigger a database query and return empty
        List<InstituteResponse> empty = instituteService.searchInstitutes("i");
        assertTrue(empty.isEmpty());
        verify(instituteRepository, never()).searchByNameOrCode(any(), any());
    }

    @Test
    void searchInstitutes_TwoCharacters_TriggersSearch() {
        when(instituteRepository.searchByNameOrCode(eq("ii"), any(Pageable.class)))
                .thenReturn(List.of(iitBombay));

        List<InstituteResponse> results = instituteService.searchInstitutes("ii");

        assertFalse(results.isEmpty());
        assertEquals(1, results.size());
        assertEquals("Indian Institute of Technology Bombay", results.get(0).getName());
        verify(instituteRepository, times(1)).searchByNameOrCode(eq("ii"), any(Pageable.class));
    }

    @Test
    void searchInstitutes_CaseInsensitivePartialMatch() {
        when(instituteRepository.searchByNameOrCode(eq("technol"), any(Pageable.class)))
                .thenReturn(List.of(iitBombay));

        List<InstituteResponse> results = instituteService.searchInstitutes("technol");

        assertEquals(1, results.size());
        assertEquals("IITB", results.get(0).getCode());
    }

    @Test
    void searchInstitutes_NoMatchingResults() {
        when(instituteRepository.searchByNameOrCode(eq("nonexistent college"), any(Pageable.class)))
                .thenReturn(Collections.emptyList());

        List<InstituteResponse> results = instituteService.searchInstitutes("nonexistent college");

        assertNotNull(results);
        assertTrue(results.isEmpty());
    }

    @Test
    void getInstituteById_Success() {
        when(instituteRepository.findById(1L)).thenReturn(Optional.of(iitBombay));

        InstituteResponse res = instituteService.getInstituteById(1L);

        assertNotNull(res);
        assertEquals(1L, res.getId());
        assertEquals("Indian Institute of Technology Bombay", res.getName());
    }

    @Test
    void getInstituteById_NotFound_ThrowsException() {
        when(instituteRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> instituteService.getInstituteById(999L));
    }

    @Test
    void requestNewInstitute_Success() {
        CreateInstituteRequest req = CreateInstituteRequest.builder()
                .instituteName("Oxford Academy")
                .userEmail("test@example.com")
                .city("Oxford")
                .country("UK")
                .build();

        when(instituteRepository.existsByNameIgnoreCase("Oxford Academy")).thenReturn(false);
        when(instituteRequestRepository.existsByInstituteNameIgnoreCaseAndStatus("Oxford Academy", "PENDING")).thenReturn(false);

        MessageResponse response = instituteService.requestNewInstitute(req);

        assertNotNull(response);
        assertTrue(response.getMessage().contains("submitted successfully"));
        verify(instituteRequestRepository, times(1)).save(any(InstituteRequest.class));
    }

    @Test
    void requestNewInstitute_AlreadyExistsInVerified_InformsUser() {
        CreateInstituteRequest req = CreateInstituteRequest.builder()
                .instituteName("Stanford University")
                .build();

        when(instituteRepository.existsByNameIgnoreCase("Stanford University")).thenReturn(true);

        MessageResponse response = instituteService.requestNewInstitute(req);

        assertTrue(response.getMessage().contains("already available"));
        verify(instituteRequestRepository, never()).save(any(InstituteRequest.class));
    }

    @Test
    void requestNewInstitute_TooShort_ThrowsBadRequest() {
        CreateInstituteRequest req = CreateInstituteRequest.builder()
                .instituteName("A")
                .build();

        assertThrows(BadRequestException.class, () -> instituteService.requestNewInstitute(req));
    }
}
