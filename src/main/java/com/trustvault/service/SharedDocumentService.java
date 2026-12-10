package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class SharedDocumentService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final DocumentShareRepository shareRepository;

    public SharedDocumentService(
            UserRepository userRepository,
            DocumentRepository documentRepository,
            DocumentShareRepository shareRepository) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.shareRepository = shareRepository;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getSharedDocuments(String email) {

        AppUser recipient = userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT)
        ).orElseThrow(() ->
                new IllegalArgumentException("User account not found.")
        );

        List<Map<String, Object>> result = new ArrayList<>();

        var shares = shareRepository
                .findAllByRecipientIdAndRevokedAtIsNull(recipient.getId());

        for (var share : shares) {

            AppUser owner = userRepository.findById(share.getOwnerId())
                    .orElseThrow(() ->
                            new IllegalArgumentException("Document owner not found."));

            documentRepository.findById(share.getDocumentId())
                    .ifPresent(document -> result.add(
                            Map.of(
                                    "documentId", document.getId(),
                                    "filename", document.getOriginalFilename(),
                                    "contentType", document.getContentType(),
                                    "fileSize", document.getFileSize(),
                                    "permission", share.getPermission(),
                                    "sharedAt", share.getSharedAt().toString(),
                                    "ownerEmail", owner.getEmail()
                            )
                    ));
        }

        return result;
    }
}
