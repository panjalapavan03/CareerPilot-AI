package com.careerpilot.api.service;

import java.time.Duration;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import com.careerpilot.api.exception.AiServiceException;

import io.netty.channel.ChannelOption;
import reactor.netty.http.client.HttpClient;
import reactor.util.retry.Retry;

@Service
public class AiResumeAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(AiResumeAnalysisService.class);
    private static final String API_KEY_HEADER = "X-AI-Service-Key";
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(150);

    private final WebClient webClient;
    private final String apiKey;

    public AiResumeAnalysisService(
            @Value("${app.ai-service.url}") String aiServiceUrl,
            @Value("${app.ai-service.api-key:}") String apiKey) {

        this.apiKey = apiKey == null ? "" : apiKey.trim();

        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 15000)
                .responseTimeout(REQUEST_TIMEOUT);

        this.webClient = WebClient.builder()
                .baseUrl(aiServiceUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .build();
    }

    public Map<String, Object> analyzeResume(
            byte[] fileBytes,
            String originalFileName,
            String jobDescription) {

        if (fileBytes == null || fileBytes.length == 0) {
            throw new IllegalArgumentException(
                    "Resume file data is missing. Please re-upload this resume."
            );
        }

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

        try {
            return webClient.post()
                    .uri("/api/v1/resume/analyze")
                    .header(API_KEY_HEADER, apiKey)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(BodyInserters.fromMultipartData(builder.build()))
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .retryWhen(Retry.backoff(1, Duration.ofSeconds(2))
                            .filter(this::isRetryable))
                    .block(REQUEST_TIMEOUT.plusSeconds(10));
        } catch (RuntimeException ex) {
            throw translateException(ex);
        }
    }

    public Map<String, Object> coachChat(Map<String, Object> payload) {
        try {
            return webClient.post()
                    .uri("/api/v1/coach/chat")
                    .header(API_KEY_HEADER, apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(payload)
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .retryWhen(Retry.backoff(1, Duration.ofSeconds(2))
                            .filter(this::isRetryable))
                    .block(REQUEST_TIMEOUT.plusSeconds(10));
        } catch (RuntimeException ex) {
            throw translateException(ex);
        }
    }

    private boolean isRetryable(Throwable throwable) {
        if (throwable instanceof WebClientRequestException) {
            return true;
        }
        if (throwable instanceof WebClientResponseException responseEx) {
            int code = responseEx.getStatusCode().value();
            return code == 502 || code == 503 || code == 504;
        }
        return false;
    }

    private AiServiceException translateException(RuntimeException ex) {
        Throwable cause = ex.getCause() != null ? ex.getCause() : ex;
        if (ex instanceof WebClientResponseException responseEx) {
            log.warn("AI service returned HTTP {}", responseEx.getStatusCode().value());
            if (responseEx.getStatusCode().is4xxClientError()) {
                return new AiServiceException(
                        HttpStatus.BAD_REQUEST,
                        extractDetail(responseEx.getResponseBodyAsString(),
                                "The analysis service could not process this request.")
                );
            }
            return new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Server is waking up. Please wait a moment and try again."
            );
        }
        if (ex instanceof WebClientRequestException || cause instanceof WebClientRequestException) {
            log.warn("Could not reach AI service: {}", ex.getMessage());
            return new AiServiceException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Server is waking up. Please wait a moment and try again."
            );
        }
        log.error("AI service call failed", ex);
        return new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Analysis service is temporarily unavailable. Please try again shortly."
        );
    }

    private String extractDetail(String body, String fallback) {
        if (body == null || body.isBlank()) {
            return fallback;
        }
        int idx = body.indexOf("\"detail\"");
        if (idx >= 0) {
            int colon = body.indexOf(':', idx);
            int firstQuote = body.indexOf('"', colon + 1);
            int lastQuote = body.indexOf('"', firstQuote + 1);
            if (firstQuote > 0 && lastQuote > firstQuote) {
                return body.substring(firstQuote + 1, lastQuote);
            }
        }
        return fallback;
    }
}
