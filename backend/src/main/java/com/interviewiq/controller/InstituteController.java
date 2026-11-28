package com.interviewiq.controller;

import com.interviewiq.dto.request.CreateInstituteRequest;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.MessageResponse;
import com.interviewiq.service.InstituteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/institutes")
public class InstituteController {

    private final InstituteService instituteService;

    public InstituteController(InstituteService instituteService) {
        this.instituteService = instituteService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<InstituteResponse>> searchInstitutes(
            @RequestParam(name = "query", required = false, defaultValue = "") String query) {
        List<InstituteResponse> results = instituteService.searchInstitutes(query);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstituteResponse> getInstituteById(@PathVariable("id") Long id) {
        InstituteResponse response = instituteService.getInstituteById(id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/request")
    public ResponseEntity<MessageResponse> requestInstitute(@Valid @RequestBody CreateInstituteRequest request) {
        MessageResponse response = instituteService.requestNewInstitute(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }
}
