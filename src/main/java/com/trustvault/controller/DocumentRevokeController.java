package com.trustvault.controller;

import com.trustvault.service.DocumentRevokeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/documents")
public class DocumentRevokeController {

    private final DocumentRevokeService revokeService;

    public DocumentRevokeController(DocumentRevokeService revokeService) {
        this.revokeService = revokeService;
    }

    @PostMapping("/{documentId}/revoke/{shareId}")
    public ResponseEntity<?> revokeShare(
            @PathVariable Long documentId,
            @PathVariable Long shareId,
            Authentication authentication) {

        try {
            revokeService.revokeShare(
                    documentId,
                    shareId,
                    authentication.getName()
            );

            return ResponseEntity.ok(
                    Map.of("message", "Document access revoked successfully.")
            );

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", ex.getMessage())
            );
        }
    }
}
