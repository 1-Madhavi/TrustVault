package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentShare;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.util.Locale;

@Service
public class DocumentAccessService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final DocumentShareRepository shareRepository;
    private final PrivateFileStorageService storageService;
    private final AuditService auditService;

    public DocumentAccessService(
            UserRepository userRepository,
            DocumentRepository documentRepository,
            DocumentShareRepository shareRepository,
            PrivateFileStorageService storageService,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.shareRepository = shareRepository;
        this.storageService = storageService;
        this.auditService = auditService;
    }

    @Transactional
    public Path accessDocument(
            Long documentId, String email, boolean download) {

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        AppUser user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() ->
                        new IllegalArgumentException("Document not found."));

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Document not found."));

        if (!document.getOwnerId().equals(user.getId())) {

            DocumentShare share = shareRepository
                    .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(
                            documentId, user.getId())
                    .orElseThrow(() ->
                            new IllegalArgumentException("Document not found."));

            if (download && !share.getPermission().equals("DOWNLOAD")) {
                throw new IllegalArgumentException(
                        "Download permission denied.");
            }
        }

        Path file = storageService.load(document.getStorageKey());

        auditService.record(
                normalizedEmail,
                download ? "DOWNLOAD" : "VIEW",
                documentId
        );

        return file;
    }
}