package com.trustvault.service;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentShare;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class DocumentShareService {

    private final DocumentRepository documentRepository;
    private final DocumentShareRepository shareRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public DocumentShareService(
            DocumentRepository documentRepository,
            DocumentShareRepository shareRepository,
            UserRepository userRepository,
            AuditService auditService) {
        this.documentRepository = documentRepository;
        this.shareRepository = shareRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public DocumentShare shareDocument(
            Long documentId,
            String ownerEmail,
            String recipientEmail,
            String permission) {

        String normalizedOwnerEmail =
                ownerEmail.trim().toLowerCase(Locale.ROOT);

        String normalizedRecipientEmail =
                recipientEmail.trim().toLowerCase(Locale.ROOT);

        String normalizedPermission =
                permission.trim().toUpperCase(Locale.ROOT);

        if (!normalizedPermission.equals("VIEW")
                && !normalizedPermission.equals("DOWNLOAD")) {
            throw new IllegalArgumentException(
                    "Permission must be VIEW or DOWNLOAD.");
        }

        AppUser owner = userRepository.findByEmail(normalizedOwnerEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Owner account not found."));

        AppUser recipient = userRepository.findByEmail(normalizedRecipientEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Recipient account not found."));

        if (owner.getId().equals(recipient.getId())) {
            throw new IllegalArgumentException(
                    "You cannot share a document with yourself.");
        }

        Document document = documentRepository.findByIdAndOwnerId(
                        documentId, owner.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Document not found or you are not its owner."));

        var existingShare = shareRepository
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(
                        document.getId(), recipient.getId());

        if (existingShare.isPresent()) {
            throw new IllegalArgumentException(
                    "This document is already shared with this user.");
        }

        DocumentShare share = new DocumentShare();
        share.setDocumentId(document.getId());
        share.setOwnerId(owner.getId());
        share.setRecipientId(recipient.getId());
        share.setPermission(normalizedPermission);

        DocumentShare savedShare = shareRepository.save(share);

        auditService.record(
                normalizedOwnerEmail,
                "SHARE",
                document.getId()
        );

        return savedShare;
    }
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getActiveShares(
            Long documentId, String ownerEmail) {

        String email = ownerEmail.trim().toLowerCase(Locale.ROOT);

        AppUser owner = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("Owner account not found."));

        Document document = documentRepository.findByIdAndOwnerId(
                        documentId, owner.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Document not found or you are not its owner."));

        List<Map<String, Object>> result = new ArrayList<>();

        var shares = shareRepository
                .findAllByDocumentIdAndRevokedAtIsNull(document.getId());

        for (DocumentShare share : shares) {
            result.add(Map.of(
                    "shareId", share.getId(),
                    "recipientId", share.getRecipientId(),
                    "permission", share.getPermission(),
                    "sharedAt", share.getSharedAt().toString()
            ));
        }

        return result;
    }
}