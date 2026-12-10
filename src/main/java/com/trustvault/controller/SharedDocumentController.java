package com.trustvault.controller;

import com.trustvault.service.SharedDocumentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class SharedDocumentController {

    private final SharedDocumentService sharedDocumentService;

    public SharedDocumentController(
            SharedDocumentService sharedDocumentService) {
        this.sharedDocumentService = sharedDocumentService;
    }

    @GetMapping("/shared-with-me")
    public List<Map<String, Object>> getSharedDocuments(
            Authentication authentication) {

        return sharedDocumentService.getSharedDocuments(
                authentication.getName()
        );
    }
}
