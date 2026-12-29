
package com.careerpilot.api.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.careerpilot.api.entity.CandidateProfile;
import com.careerpilot.api.service.CandidateProfileService;

@RestController
@RequestMapping("/api/v1/candidate/profile")
public class CandidateProfileController {

    private final CandidateProfileService profileService;

    public CandidateProfileController(
            CandidateProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<?> getProfile(Authentication authentication) {

        return profileService.getProfile(authentication.getName())
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping
    public ResponseEntity<?> saveProfile(
            @RequestBody CandidateProfile profile,
            Authentication authentication) {

        CandidateProfile saved = profileService.saveProfile(
                authentication.getName(), profile);

        return ResponseEntity.ok(Map.of(
                "message", "Candidate profile saved successfully",
                "profileId", saved.getId()
        ));
    }
}
