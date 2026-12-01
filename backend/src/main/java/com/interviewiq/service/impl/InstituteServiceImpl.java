package com.interviewiq.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.interviewiq.config.CacheNames;
import com.interviewiq.dto.request.CreateInstituteRequest;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.MessageResponse;
import com.interviewiq.entity.Institute;
import com.interviewiq.entity.InstituteRequest;
import com.interviewiq.exception.BadRequestException;
import com.interviewiq.exception.ResourceNotFoundException;
import com.interviewiq.repository.InstituteRepository;
import com.interviewiq.repository.InstituteRequestRepository;
import com.interviewiq.service.InstituteService;
import jakarta.annotation.PostConstruct;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class InstituteServiceImpl implements InstituteService {

    private static final Logger logger = LoggerFactory.getLogger(InstituteServiceImpl.class);

    private final InstituteRepository instituteRepository;
    private final InstituteRequestRepository instituteRequestRepository;
    private final ObjectMapper objectMapper;
    private final List<CollegeRecord> directoryRecords = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CollegeRecord {
        private String name;
        private String code;
        private String city;
        private String state;
        private String country;
    }

    @Autowired
    public InstituteServiceImpl(InstituteRepository instituteRepository,
                                InstituteRequestRepository instituteRequestRepository,
                                ObjectMapper objectMapper) {
        this.instituteRepository = instituteRepository;
        this.instituteRequestRepository = instituteRequestRepository;
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
    }

    public InstituteServiceImpl(InstituteRepository instituteRepository,
                                InstituteRequestRepository instituteRequestRepository) {
        this(instituteRepository, instituteRequestRepository, new ObjectMapper());
    }

    @PostConstruct
    public void loadDirectory() {
        try {
            ClassPathResource resource = new ClassPathResource("colleges.json");
            if (resource.exists()) {
                try (InputStream is = resource.getInputStream()) {
                    List<CollegeRecord> records = objectMapper.readValue(
                            is,
                            new TypeReference<List<CollegeRecord>>() {}
                    );
                    if (records != null && !records.isEmpty()) {
                        directoryRecords.addAll(records);
                        logger.info("Loaded {} institutions into live directory index.", directoryRecords.size());
                    }
                }
            } else {
                logger.warn("colleges.json resource not found on classpath.");
            }
        } catch (Exception e) {
            logger.warn("Could not load colleges.json directory: {}", e.getMessage());
        }
    }

    @Override
    @Cacheable(
            value = CacheNames.INSTITUTES,
            key = "#query != null ? #query.trim().toLowerCase() : ''",
            condition = "#query != null && #query.trim().length() >= 2",
            sync = true
    )
    @Transactional
    public List<InstituteResponse> searchInstitutes(String query) {
        if (query == null || query.trim().length() < 2) {
            return Collections.emptyList();
        }

        String sanitizedQuery = query.trim().toLowerCase();
        List<Institute> matchingInstitutes = instituteRepository.searchByNameOrCode(
                sanitizedQuery,
                PageRequest.of(0, 10)
        );

        List<InstituteResponse> responses = new ArrayList<>();
        Set<String> seenNames = new HashSet<>();

        for (Institute inst : matchingInstitutes) {
            responses.add(mapToResponse(inst));
            seenNames.add(inst.getName().toLowerCase());
        }

        // If fewer than 10 results in database, search the 38,000+ live college directory
        if (responses.size() < 10 && !directoryRecords.isEmpty()) {
            for (CollegeRecord record : directoryRecords) {
                if (record.getName() != null && record.getName().toLowerCase().contains(sanitizedQuery)) {
                    String normName = record.getName().toLowerCase();
                    if (!seenNames.contains(normName)) {
                        // Persist or resolve to provide an official database ID
                        Institute inst = instituteRepository.findByNameIgnoreCase(record.getName())
                                .orElseGet(() -> instituteRepository.save(Institute.builder()
                                        .name(record.getName())
                                        .code(record.getCode())
                                        .city(record.getCity())
                                        .state(record.getState())
                                        .country(record.getCountry() != null ? record.getCountry() : "India")
                                        .status("VERIFIED")
                                        .build()));

                        responses.add(mapToResponse(inst));
                        seenNames.add(normName);

                        if (responses.size() >= 10) {
                            break;
                        }
                    }
                }
            }
        }

        return responses;
    }

    @Override
    @Cacheable(
            value = CacheNames.INSTITUTE_BY_ID,
            key = "#id",
            condition = "#id != null",
            sync = true
    )
    @Transactional(readOnly = true)
    public InstituteResponse getInstituteById(Long id) {
        Institute institute = instituteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Institute not found with ID: " + id));
        return mapToResponse(institute);
    }

    @Override
    @Transactional
    public MessageResponse requestNewInstitute(CreateInstituteRequest request) {
        String name = request.getInstituteName().trim();
        if (name.length() < 2) {
            throw new BadRequestException("Institute name must be at least 2 characters");
        }

        if (instituteRepository.existsByNameIgnoreCase(name)) {
            return new MessageResponse("This institute is already available in the verified directory.");
        }

        if (instituteRequestRepository.existsByInstituteNameIgnoreCaseAndStatus(name, "PENDING")) {
            return new MessageResponse("A request for this institute is already pending verification.");
        }

        InstituteRequest req = InstituteRequest.builder()
                .instituteName(name)
                .userEmail(request.getUserEmail() != null ? request.getUserEmail().trim() : null)
                .city(request.getCity() != null ? request.getCity().trim() : null)
                .state(request.getState() != null ? request.getState().trim() : null)
                .country(request.getCountry() != null ? request.getCountry().trim() : null)
                .status("PENDING")
                .build();

        instituteRequestRepository.save(req);
        logger.info("New institute request submitted for: {}", name);

        return new MessageResponse("Institute addition request submitted successfully for review.");
    }

    private InstituteResponse mapToResponse(Institute inst) {
        return InstituteResponse.builder()
                .id(inst.getId())
                .name(inst.getName())
                .code(inst.getCode())
                .city(inst.getCity())
                .state(inst.getState())
                .country(inst.getCountry())
                .build();
    }
}
