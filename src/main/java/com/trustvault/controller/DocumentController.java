package com.trustvault.controller;

import com.trustvault.entity.Document;
import com.trustvault.service.DocumentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> upload(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        try {
            Document document = documentService.upload(
                    authentication.getName(), file);

            return ResponseEntity.ok(Map.of(
                    "message", "Document uploaded successfully.",
                    "documentId", document.getId(),
                    "filename", document.getOriginalFilename()
            ));

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/my")
    public ResponseEntity<List<Document>> myDocuments(
            Authentication authentication) {

        return ResponseEntity.ok(
                documentService.getMyDocuments(authentication.getName()));
    }
}