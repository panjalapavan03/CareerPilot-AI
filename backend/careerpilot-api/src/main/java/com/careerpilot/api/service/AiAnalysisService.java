
package com.careerpilot.api.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.careerpilot.api.entity.Resume;

@Service
public class AiAnalysisService {

    private final WebClient webClient;
    private final ResumeService resumeService;

    public AiAnalysisService(
            @Value("${app.ai-service.url}") String aiServiceUrl,
            ResumeService resumeService) {

        this.webClient = WebClient.builder()
                .baseUrl(aiServiceUrl)
                .build();

        this.resumeService = resumeService;
    }

    public String analyzeResume(Long resumeId, String email)
            throws IOException {

        Resume resume = resumeService.getResumeByIdForUser(
                resumeId, email
        );

        byte[] fileBytes = Files.readAllBytes(
                Path.of(resume.getFilePath())
        );

        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("file", new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return resume.getOriginalFileName();
            }
        });

        return webClient.post()
                .uri("/api/v1/resume/analyze")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .bodyValue(builder.build())
                .retrieve()
                .bodyToMono(String.class)
                .block();
    }
}
