package com.trustvault.repository;

import com.trustvault.entity.DocumentShare;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentShareRepository
        extends JpaRepository<DocumentShare, Long> {

    Optional<DocumentShare>
    findByDocumentIdAndRecipientIdAndRevokedAtIsNull(
            Long documentId,
            Long recipientId
    );

    List<DocumentShare>
    findAllByRecipientIdAndRevokedAtIsNull(Long recipientId);

    List<DocumentShare>
    findAllByDocumentIdAndRevokedAtIsNull(Long documentId);
}
