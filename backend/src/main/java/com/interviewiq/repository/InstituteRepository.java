package com.interviewiq.repository;

import com.interviewiq.entity.Institute;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InstituteRepository extends JpaRepository<Institute, Long> {

    @Query("SELECT i FROM Institute i WHERE LOWER(i.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(i.code) LIKE LOWER(CONCAT('%', :query, '%')) ORDER BY i.name ASC")
    List<Institute> searchByNameOrCode(@Param("query") String query, Pageable pageable);

    Optional<Institute> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}
