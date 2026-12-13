package com.trustvault.controller;

import com.trustvault.entity.Document;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.service.DocumentAccessService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/documents")
public class DocumentAccessController {

    private static final Logger logger =
            LoggerFactory.getLogger(DocumentAccessController.class);

    private final DocumentAccessService accessService;
    private final DocumentRepository documentRepository;

    public DocumentAccessController(
            DocumentAccessService accessService,
            DocumentRepository documentRepository) {
        this.accessService = accessService;
        this.documentRepository = documentRepository;
    }

    @GetMapping("/{documentId}/view")
    public ResponseEntity<?> viewDocument(
            @PathVariable Long documentId,
            Authentication authentication) {
        return deliver(documentId, authentication, false);
    }

    @GetMapping("/{documentId}/download")
    public ResponseEntity<?> downloadDocument(
            @PathVariable Long documentId,
            Authentication authentication) {
        return deliver(documentId, authentication, true);
    }

    private ResponseEntity<?> deliver(
            Long documentId,
            Authentication authentication,
            boolean download) {

        try {
            byte[] fileData = accessService.accessDocument(
                    documentId, authentication.getName(), download);

            Document document = documentRepository.findById(documentId)
                    .orElseThrow();

            MediaType mediaType;
            try {
                mediaType = MediaType.parseMediaType(
                        document.getContentType());
            } catch (Exception ex) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(fileData.length)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            org.springframework.http.ContentDisposition
                                    .builder(download ? "attachment" : "inline")
                                    .filename(document.getOriginalFilename(),
                                            StandardCharsets.UTF_8)
                                    .build()
                                    .toString())
                    .header("X-Content-Type-Options", "nosniff")
                    .body(fileData);

        } catch (IllegalArgumentException ex) {
            logger.warn("Document access failed for document ID {}: {}",
                    documentId, ex.getMessage());
            return ResponseEntity.notFound().build();
        }
    }
}