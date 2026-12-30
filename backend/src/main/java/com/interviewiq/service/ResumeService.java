package com.interviewiq.service;

import com.interviewiq.dto.response.ResumeDetailResponse;
import com.interviewiq.dto.response.ResumeUploadResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ResumeService {

    ResumeUploadResponse uploadResume(MultipartFile file, Long userId);

    ResumeDetailResponse getLatestResume(Long userId);

    ResumeDetailResponse getResumeById(Long resumeId, Long userId);

    List<ResumeDetailResponse.SkillInfo> getResumeSkills(Long resumeId, Long userId);

    ResumeDetailResponse reanalyzeLatestResume(Long userId);
}
