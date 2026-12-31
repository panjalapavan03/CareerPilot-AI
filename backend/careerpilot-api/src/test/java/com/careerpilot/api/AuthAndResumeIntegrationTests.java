package com.careerpilot.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class AuthAndResumeIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String registerAndLogin(String fullName, String email, String password) throws Exception {
        String registerBody = String.format(
                "{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"%s\"}",
                fullName, email, password
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email));

        String loginBody = String.format(
                "{\"email\":\"%s\",\"password\":\"%s\"}",
                email, password
        );

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void registerLoginWrongPasswordAndDuplicateEmail() throws Exception {
        registerAndLogin("Alice Tester", "alice.test@example.com", "StrongPass123");

        // Duplicate registration -> 409 Conflict
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Alice Two\",\"email\":\"alice.test@example.com\",\"password\":\"StrongPass123\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").isNotEmpty());

        // Wrong password -> 401 Unauthorized
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alice.test@example.com\",\"password\":\"WrongPass999\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Invalid email or password"));
    }

    @Test
    void resumeStoredInDbIsolatedPerUserAndDeletable() throws Exception {
        String tokenA = registerAndLogin("User Alpha", "alpha.iso@example.com", "StrongPass123");
        String tokenB = registerAndLogin("User Beta", "beta.iso@example.com", "StrongPass123");

        MockMultipartFile validPdf = new MockMultipartFile(
                "file",
                "resume.pdf",
                "application/pdf",
                "%PDF-1.4\nSample content".getBytes(StandardCharsets.UTF_8)
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/candidate/resumes")
                        .file(validPdf)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.resumeId").isNumber())
                .andReturn();

        long resumeId = objectMapper
                .readTree(uploadResult.getResponse().getContentAsString())
                .get("resumeId").asLong();

        // User A sees the resume
        mockMvc.perform(get("/api/v1/candidate/resumes")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].resumeId").value(resumeId));

        // User B CANNOT delete or analyze User A's resume -> 404 Not Found
        mockMvc.perform(delete("/api/v1/candidate/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/candidate/resumes/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNotFound());

        // User A CAN delete own resume
        mockMvc.perform(delete("/api/v1/candidate/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/candidate/resumes")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void uploadRejectsFakePdfWith400() throws Exception {
        String token = registerAndLogin("Fake File User", "fake.pdf@example.com", "StrongPass123");

        MockMultipartFile fakePdf = new MockMultipartFile(
                "file",
                "fake.pdf",
                "application/pdf",
                "not actually a pdf".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/v1/candidate/resumes")
                        .file(fakePdf)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("File content does not match the selected file type."));
    }

    @Test
    void coachEndpointRequiresLogin() throws Exception {
        mockMvc.perform(post("/api/v1/candidate/coach/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"help\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void updateAndDeleteAccountWork() throws Exception {
        String token = registerAndLogin("Delete Me", "delete.me@example.com", "StrongPass123");

        mockMvc.perform(put("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Updated Name\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Name"));

        mockMvc.perform(delete("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"delete.me@example.com\",\"password\":\"StrongPass123\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void corsRejectsUnconfiguredOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/candidate/resumes")
                        .header("Origin", "https://evil.example.com")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "authorization,content-type"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }
}
