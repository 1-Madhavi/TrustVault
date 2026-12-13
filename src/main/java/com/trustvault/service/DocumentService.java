package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentContent;
import com.trustvault.repository.DocumentContentRepository;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final DocumentContentRepository contentRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public DocumentService(
            DocumentRepository documentRepository,
            DocumentContentRepository contentRepository,
            UserRepository userRepository,
            AuditService auditService) {
        this.documentRepository = documentRepository;
        this.contentRepository = contentRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public Document upload(String email, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file.");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB.");
        }

        String filename = file.getOriginalFilename();

        if (filename == null || filename.isBlank()) {
            throw new IllegalArgumentException("Invalid filename.");
        }

        filename = filename.replace("\\", "/");
        filename = filename.substring(filename.lastIndexOf("/") + 1);

        String lowerName = filename.toLowerCase(Locale.ROOT);
        String contentType = file.getContentType();

        byte[] fileData;
        try {
            fileData = file.getBytes();
        } catch (IOException ex) {
            throw new IllegalArgumentException(
                    "Unable to read uploaded file.");
        }

        boolean validPdf = lowerName.endsWith(".pdf")
                && fileData.length >= 5
                && fileData[0] == '%'
                && fileData[1] == 'P'
                && fileData[2] == 'D'
                && fileData[3] == 'F'
                && fileData[4] == '-';

        boolean validPng = lowerName.endsWith(".png")
                && fileData.length >= 8
                && (fileData[0] & 0xFF) == 0x89
                && fileData[1] == 'P'
                && fileData[2] == 'N'
                && fileData[3] == 'G'
                && fileData[4] == 0x0D
                && fileData[5] == 0x0A
                && fileData[6] == 0x1A
                && fileData[7] == 0x0A;

        boolean validJpeg = (lowerName.endsWith(".jpg")
                || lowerName.endsWith(".jpeg"))
                && fileData.length >= 3
                && (fileData[0] & 0xFF) == 0xFF
                && (fileData[1] & 0xFF) == 0xD8
                && (fileData[2] & 0xFF) == 0xFF;

        if (!(validPdf || validPng || validJpeg)) {
            throw new IllegalArgumentException(
                    "Only valid PDF, PNG, and JPEG files are allowed.");
        }

        String expectedType = validPdf ? "application/pdf"
                : validPng ? "image/png" : "image/jpeg";

        if (contentType != null
                && !contentType.equalsIgnoreCase(expectedType)
                && !contentType.equalsIgnoreCase(
                "application/octet-stream")) {
            throw new IllegalArgumentException(
                    "File content type does not match its extension.");
        }

        AppUser owner = userRepository.findByEmail(
                        email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found."));

        Document document = new Document();
        document.setOwnerId(owner.getId());
        document.setOriginalFilename(filename);
        document.setStorageKey(UUID.randomUUID().toString());
        document.setContentType(expectedType);
        document.setFileSize((long) fileData.length);

        Document saved = documentRepository.save(document);

        DocumentContent content = new DocumentContent(
                saved.getId(), fileData);
        contentRepository.save(content);

        auditService.record(
                email.trim().toLowerCase(Locale.ROOT),
                "UPLOAD",
                saved.getId());

        return saved;
    }

    @Transactional(readOnly = true)
    public List<Document> getMyDocuments(String email) {
        AppUser owner = userRepository.findByEmail(
                        email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found."));

        return documentRepository
                .findAllByOwnerIdOrderByCreatedAtDesc(owner.getId());
    }
}