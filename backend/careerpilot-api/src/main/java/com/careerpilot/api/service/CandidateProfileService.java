
package com.careerpilot.api.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerpilot.api.entity.CandidateProfile;
import com.careerpilot.api.entity.User;
import com.careerpilot.api.repository.CandidateProfileRepository;

@Service
public class CandidateProfileService {

    private final CandidateProfileRepository profileRepository;
    private final UserService userService;

    public CandidateProfileService(
            CandidateProfileRepository profileRepository,
            UserService userService) {
        this.profileRepository = profileRepository;
        this.userService = userService;
    }

    public Optional<CandidateProfile> getProfile(String email) {
        User user = userService.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return profileRepository.findByUser(user);
    }

    @Transactional
    public CandidateProfile saveProfile(
            String email, CandidateProfile profile) {

        User user = userService.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        CandidateProfile existing = profileRepository.findByUser(user)
                .orElse(new CandidateProfile());

        existing.setUser(user);
        existing.setHeadline(profile.getHeadline());
        existing.setPhone(profile.getPhone());
        existing.setLocation(profile.getLocation());
        existing.setSummary(profile.getSummary());
        existing.setSkills(profile.getSkills());
        existing.setEducation(profile.getEducation());
        existing.setExperience(profile.getExperience());
        existing.setLinkedinUrl(profile.getLinkedinUrl());
        existing.setGithubUrl(profile.getGithubUrl());
        existing.setPortfolioUrl(profile.getPortfolioUrl());

        return profileRepository.save(existing);
    }
}
