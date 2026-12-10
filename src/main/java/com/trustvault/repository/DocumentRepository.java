package com.trustvault.repository;

import com.trustvault.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findAllByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    Optional<Document> findByIdAndOwnerId(Long id, Long ownerId);
}