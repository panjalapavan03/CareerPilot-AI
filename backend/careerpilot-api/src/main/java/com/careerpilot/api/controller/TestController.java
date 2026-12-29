
package com.careerpilot.api.controller;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/test")
public class TestController {

    @GetMapping("/protected")
public Map<String, String> protectedEndpoint(Authentication authentication) {
    return Map.of(
        "loggedInUser", authentication.getName(),
        "authorities", authentication.getAuthorities().toString()
    );
}
}
