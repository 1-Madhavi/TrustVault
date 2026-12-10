package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final PrivateFileStorageService storageService;
    private final AuditService auditService;

    public DocumentService(
            DocumentRepository documentRepository,
            UserRepository userRepository,
            PrivateFileStorageService storageService,
            AuditService auditService) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.auditService = auditService;
    }

    public Document upload(String email, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file.");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException("File size must not exceed 10 MB.");
        }

        String filename = file.getOriginalFilename();

        if (filename == null || filename.isBlank()) {
            throw new IllegalArgumentException("Invalid filename.");
        }

        filename = filename.replace("\\", "/");
        filename = filename.substring(filename.lastIndexOf("/") + 1);

        String lowerName = filename.toLowerCase(Locale.ROOT);
        String contentType = file.getContentType();

        try {
            byte[] header = file.getInputStream().readNBytes(8);

            boolean validPdf = lowerName.endsWith(".pdf")
                    && header.length >= 5
                    && header[0] == '%'
                    && header[1] == 'P'
                    && header[2] == 'D'
                    && header[3] == 'F'
                    && header[4] == '-';

            boolean validPng = lowerName.endsWith(".png")
                    && header.length >= 8
                    && (header[0] & 0xFF) == 0x89
                    && header[1] == 'P'
                    && header[2] == 'N'
                    && header[3] == 'G'
                    && header[4] == 0x0D
                    && header[5] == 0x0A
                    && header[6] == 0x1A
                    && header[7] == 0x0A;

            boolean validJpeg = lowerName.endsWith(".jpg")
                    || lowerName.endsWith(".jpeg");

            validJpeg = validJpeg
                    && header.length >= 3
                    && (header[0] & 0xFF) == 0xFF
                    && (header[1] & 0xFF) == 0xD8
                    && (header[2] & 0xFF) == 0xFF;

            if (!(validPdf || validPng || validJpeg)) {
                throw new IllegalArgumentException(
                        "Only valid PDF, PNG, and JPEG files are allowed.");
            }

            String expectedType = validPdf ? "application/pdf"
                    : validPng ? "image/png" : "image/jpeg";

            if (contentType != null
                    && !contentType.equalsIgnoreCase(expectedType)
                    && !contentType.equalsIgnoreCase("application/octet-stream")) {
                throw new IllegalArgumentException("File content type does not match its extension.");
            }

        } catch (IOException ex) {
            throw new IllegalArgumentException("Unable to validate uploaded file.");
        }

        AppUser owner = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        String storageKey = storageService.store(file);

        Document document = new Document();
        document.setOwnerId(owner.getId());
        document.setOriginalFilename(filename);
        document.setStorageKey(storageKey);
        document.setContentType(lowerName.endsWith(".pdf")
                ? "application/pdf"
                : lowerName.endsWith(".png") ? "image/png" : "image/jpeg");
        document.setFileSize(file.getSize());

        Document saved = documentRepository.save(document);

        auditService.record(email, "UPLOAD", saved.getId());

        return saved;
    }

    public java.util.List<Document> getMyDocuments(String email) {
        AppUser owner = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        return documentRepository.findAllByOwnerIdOrderByCreatedAtDesc(owner.getId());
    }
}