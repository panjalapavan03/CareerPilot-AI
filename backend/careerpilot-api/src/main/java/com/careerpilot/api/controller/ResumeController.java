package com.careerpilot.api.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.careerpilot.api.entity.Resume;
import com.careerpilot.api.service.AiResumeAnalysisService;
import com.careerpilot.api.service.ResumeService;

@RestController
@RequestMapping("/api/v1/candidate/resumes")
public class ResumeController {

    private final ResumeService resumeService;
    private final AiResumeAnalysisService aiResumeAnalysisService;

    public ResumeController(
            ResumeService resumeService,
            AiResumeAnalysisService aiResumeAnalysisService) {

        this.resumeService = resumeService;
        this.aiResumeAnalysisService = aiResumeAnalysisService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadResume(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) throws Exception {

        Resume resume = resumeService.uploadResume(
                authentication.getName(), file);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Resume uploaded successfully",
                "resumeId", resume.getId(),
                "fileName", resume.getOriginalFileName(),
                "fileType", resume.getFileType(),
                "fileSize", resume.getFileSize()
        ));
    }

    @GetMapping
    public ResponseEntity<?> getMyResumes(Authentication authentication) {
        List<Map<String, Object>> resumes = resumeService
                .getMyResumes(authentication.getName())
                .stream()
                .map(resume -> Map.<String, Object>of(
                        "resumeId", resume.getId(),
                        "fileName", resume.getOriginalFileName(),
                        "fileType", resume.getFileType(),
                        "fileSize", resume.getFileSize(),
                        "uploadedAt", resume.getUploadedAt() != null ? resume.getUploadedAt().toString() : ""
                ))
                .toList();

        return ResponseEntity.ok(resumes);
    }

    @PostMapping("/{resumeId}/analyze")
    public ResponseEntity<?> analyzeResume(
            @PathVariable Long resumeId,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {

        Resume resume = resumeService.getResumeByIdForUser(
                resumeId,
                authentication.getName()
        );

        String jobDescription = body != null ? body.getOrDefault("jobDescription", "") : "";

        Map<String, Object> analysis =
                aiResumeAnalysisService.analyzeResume(
                        resume.getFileData(),
                        resume.getOriginalFileName(),
                        jobDescription
                );

        return ResponseEntity.ok(analysis);
    }

    @DeleteMapping("/{resumeId}")
    public ResponseEntity<?> deleteResume(
            @PathVariable Long resumeId,
            Authentication authentication) {

        resumeService.deleteResume(resumeId, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Resume deleted successfully."));
    }
}
