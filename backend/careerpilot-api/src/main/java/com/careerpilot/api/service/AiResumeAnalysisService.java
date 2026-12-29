package com.careerpilot.api.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class AiResumeAnalysisService {

    private final WebClient webClient;

    public AiResumeAnalysisService(
            @Value("${app.ai-service.url}") String aiServiceUrl) {

        this.webClient = WebClient.builder()
                .baseUrl(aiServiceUrl)
                .build();
    }

    public Map<String, Object> analyzeResume(
            String filePath,
            String originalFileName) throws IOException {
        return analyzeResume(filePath, originalFileName, "");
    }

    public Map<String, Object> analyzeResume(
            String filePath,
            String originalFileName,
            String jobDescription) throws IOException {

        Path path = Path.of(filePath);

        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new IllegalArgumentException(
                    "Resume file not found"
            );
        }

        byte[] fileBytes = Files.readAllBytes(path);

        ByteArrayResource resource = new ByteArrayResource(fileBytes) {
            @Override
            public String getFilename() {
                return originalFileName;
            }
        };

        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("file", resource)
                .contentType(MediaType.APPLICATION_OCTET_STREAM);

        if (jobDescription != null && !jobDescription.isBlank()) {
            builder.part("job_description", jobDescription.trim());
        }

        return webClient.post()
                .uri("/api/v1/resume/analyze")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block(Duration.ofSeconds(60));
    }
}
