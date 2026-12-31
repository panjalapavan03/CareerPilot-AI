package com.careerpilot.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.careerpilot.api.entity.CandidateProfile;
import com.careerpilot.api.entity.User;

public interface CandidateProfileRepository
        extends JpaRepository<CandidateProfile, Long> {

    Optional<CandidateProfile> findByUser(User user);

    boolean existsByUser(User user);

    void deleteByUser(User user);
}
