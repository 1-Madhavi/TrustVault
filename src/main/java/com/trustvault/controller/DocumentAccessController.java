package com.trustvault.controller;

import com.trustvault.entity.Document;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.service.DocumentAccessService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Path;

@RestController
@RequestMapping("/api/documents")
public class DocumentAccessController {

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
            Path file = accessService.accessDocument(
                    documentId, authentication.getName(), download);

            Document document = documentRepository.findById(documentId)
                    .orElseThrow();

            String contentType = document.getContentType();

            MediaType mediaType;
            try {
                mediaType = MediaType.parseMediaType(contentType);
            } catch (Exception ex) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(document.getFileSize())
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            org.springframework.http.ContentDisposition
                                    .builder(download ? "attachment" : "inline")
                                    .filename(document.getOriginalFilename(),
                                            java.nio.charset.StandardCharsets.UTF_8)
                                    .build()
                                    .toString())
                    .header("X-Content-Type-Options", "nosniff")
                    .body(new FileSystemResource(file));

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.notFound().build();
        }
    }
}
