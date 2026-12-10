package com.trustvault.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class PrivateFileStorageService {

    private final Path storageDirectory;

    public PrivateFileStorageService(
            @Value("${trustvault.storage.location:./trustvault-private-storage}")
            String storageLocation) {

        this.storageDirectory = Path.of(storageLocation)
                .toAbsolutePath()
                .normalize();
    }

    public String store(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file.");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB.");
        }

        String storageKey = UUID.randomUUID().toString();
        Path destination = storageDirectory.resolve(storageKey).normalize();

        if (!destination.getParent().equals(storageDirectory)) {
            throw new IllegalArgumentException("Invalid storage location.");
        }

        try {
            Files.createDirectories(storageDirectory);
            Files.copy(file.getInputStream(), destination,
                    StandardCopyOption.REPLACE_EXISTING);
            return storageKey;

        } catch (IOException ex) {
            throw new IllegalStateException(
                    "Unable to store the uploaded file.", ex);
        }
    }

    public Path load(String storageKey) {

        if (storageKey == null
                || !storageKey.matches(
                "[0-9a-fA-F-]{36}")) {
            throw new IllegalArgumentException("Invalid storage key.");
        }

        Path file = storageDirectory.resolve(storageKey)
                .normalize();

        if (!file.getParent().equals(storageDirectory)
                || !Files.isRegularFile(file)) {
            throw new IllegalArgumentException(
                    "Stored document not found.");
        }

        return file;
    }
}