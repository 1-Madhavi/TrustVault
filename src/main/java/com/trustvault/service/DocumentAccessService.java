package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentContent;
import com.trustvault.entity.DocumentShare;
import com.trustvault.repository.DocumentContentRepository;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class DocumentAccessService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final DocumentShareRepository shareRepository;
    private final DocumentContentRepository contentRepository;
    private final AuditService auditService;

    public DocumentAccessService(
            UserRepository userRepository,
            DocumentRepository documentRepository,
            DocumentShareRepository shareRepository,
            DocumentContentRepository contentRepository,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.shareRepository = shareRepository;
        this.contentRepository = contentRepository;
        this.auditService = auditService;
    }

    @Transactional
    public byte[] accessDocument(
            Long documentId, String email, boolean download) {

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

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

            if (download
                    && !share.getPermission().equals("DOWNLOAD")) {
                throw new IllegalArgumentException(
                        "Download permission denied.");
            }
        }

        DocumentContent content = contentRepository.findById(documentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Stored document not found."));

        byte[] fileData = content.getFileData();

        if (fileData == null || fileData.length == 0) {
            throw new IllegalArgumentException(
                    "Stored document is empty.");
        }

        auditService.record(
                normalizedEmail,
                download ? "DOWNLOAD" : "VIEW",
                documentId
        );

        return fileData;
    }
}