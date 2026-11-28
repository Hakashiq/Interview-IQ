package com.interviewiq.service;

import com.interviewiq.dto.request.CreateInstituteRequest;
import com.interviewiq.dto.response.InstituteResponse;
import com.interviewiq.dto.response.MessageResponse;

import java.util.List;

public interface InstituteService {
    List<InstituteResponse> searchInstitutes(String query);
    InstituteResponse getInstituteById(Long id);
    MessageResponse requestNewInstitute(CreateInstituteRequest request);
}
