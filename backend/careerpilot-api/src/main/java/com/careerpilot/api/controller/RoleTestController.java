package com.careerpilot.api.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class RoleTestController {

    @GetMapping("/candidate/test")
    public Map<String, String> candidateTest() {
        return Map.of(
            "message", "Candidate access successful"
        );
    }

    @GetMapping("/recruiter/test")
    public Map<String, String> recruiterTest() {
        return Map.of(
            "message", "Recruiter access successful"
        );
    }
}