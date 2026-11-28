package com.interviewiq.repository;

import com.interviewiq.entity.InstituteRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InstituteRequestRepository extends JpaRepository<InstituteRequest, Long> {
    List<InstituteRequest> findByStatusOrderByCreatedAtDesc(String status);
    boolean existsByInstituteNameIgnoreCaseAndStatus(String instituteName, String status);
}
