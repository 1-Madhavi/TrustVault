package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentShare;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class DocumentRevokeService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final DocumentShareRepository shareRepository;
    private final AuditService auditService;

    public DocumentRevokeService(
            UserRepository userRepository,
            DocumentRepository documentRepository,
            DocumentShareRepository shareRepository,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.shareRepository = shareRepository;
        this.auditService = auditService;
    }

    @Transactional
    public void revokeShare(
            Long documentId, Long shareId, String ownerEmail) {

        String email = ownerEmail.trim().toLowerCase(Locale.ROOT);

        AppUser owner = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User account not found."));

        Document document = documentRepository
                .findByIdAndOwnerId(documentId, owner.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Document not found or you are not its owner."));

        DocumentShare share = shareRepository.findById(shareId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Share not found."));

        if (!share.getDocumentId().equals(document.getId())
                || !share.getOwnerId().equals(owner.getId())) {
            throw new IllegalArgumentException(
                    "You are not authorized to revoke this share.");
        }

        if (share.getRevokedAt() != null) {
            throw new IllegalArgumentException(
                    "This share has already been revoked.");
        }

        share.setRevokedAt(LocalDateTime.now());
        shareRepository.save(share);

        auditService.record(email, "REVOKE", document.getId());
    }
}