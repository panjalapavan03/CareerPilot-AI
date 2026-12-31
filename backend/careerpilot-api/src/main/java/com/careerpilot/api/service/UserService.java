package com.careerpilot.api.service;

import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerpilot.api.entity.User;
import com.careerpilot.api.exception.EmailAlreadyExistsException;
import com.careerpilot.api.exception.ResourceNotFoundException;
import com.careerpilot.api.repository.CandidateProfileRepository;
import com.careerpilot.api.repository.ResumeRepository;
import com.careerpilot.api.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final CandidateProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       ResumeRepository resumeRepository,
                       CandidateProfileRepository profileRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.resumeRepository = resumeRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User registerUser(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new EmailAlreadyExistsException("Email is already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Transactional
    public User updateFullName(String email, String fullName) {
        if (fullName == null || fullName.trim().length() < 3 || fullName.trim().length() > 100) {
            throw new IllegalArgumentException("Full name must be between 3 and 100 characters.");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setFullName(fullName.trim());
        return userRepository.save(user);
    }

    @Transactional
    public void deleteAccount(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        resumeRepository.deleteByUser(user);
        profileRepository.deleteByUser(user);
        userRepository.delete(user);
    }
}
