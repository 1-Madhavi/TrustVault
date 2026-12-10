package com.trustvault.controller;

import com.trustvault.dto.ShareRequest;
import com.trustvault.entity.DocumentShare;
import com.trustvault.service.DocumentShareService;
import java.util.List;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class DocumentShareController {

    private final DocumentShareService shareService;

    public DocumentShareController(DocumentShareService shareService) {
        this.shareService = shareService;
    }

    @PostMapping("/{documentId}/share")
    public ResponseEntity<?> shareDocument(
            @PathVariable Long documentId,
            @Valid @RequestBody ShareRequest request,
            Authentication authentication) {

        try {
            DocumentShare share = shareService.shareDocument(
                    documentId,
                    authentication.getName(),
                    request.getRecipientEmail(),
                    request.getPermission()
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of(
                            "message", "Document shared successfully.",
                            "shareId", share.getId(),
                            "documentId", share.getDocumentId(),
                            "permission", share.getPermission(),
                            "status", "ACTIVE"
                    )
            );

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", ex.getMessage())
            );
        }
    }
    @GetMapping("/{documentId}/shares")
    public List<Map<String, Object>> getActiveShares(
            @PathVariable Long documentId,
            Authentication authentication) {

        return shareService.getActiveShares(
                documentId,
                authentication.getName()
        );
    }
}
