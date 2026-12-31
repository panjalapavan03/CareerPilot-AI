package com.careerpilot.api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.careerpilot.api.entity.Resume;
import com.careerpilot.api.entity.User;

public interface ResumeRepository extends JpaRepository<Resume, Long> {

    List<Resume> findByUserOrderByUploadedAtDesc(User user);
    Optional<Resume> findByIdAndUser(Long id, User user);
    boolean existsByStoredFileName(String storedFileName);
    void deleteByUser(User user);
}
