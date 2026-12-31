package com.careerpilot.api.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.careerpilot.api.service.AiResumeAnalysisService;

@RestController
@RequestMapping("/api/v1/candidate/coach")
public class CoachController {

    private final AiResumeAnalysisService aiResumeAnalysisService;

    public CoachController(AiResumeAnalysisService aiResumeAnalysisService) {
        this.aiResumeAnalysisService = aiResumeAnalysisService;
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @RequestBody Map<String, Object> body,
            Authentication authentication) {

        Object question = body != null ? body.get("question") : null;
        if (question == null || question.toString().isBlank()) {
            throw new IllegalArgumentException("Please enter a question.");
        }

        Map<String, Object> reply = aiResumeAnalysisService.coachChat(body);
        return ResponseEntity.ok(reply);
    }
}
