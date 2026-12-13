package com.trustvault.repository;

import com.trustvault.entity.DocumentShare;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentShareRepository
        extends JpaRepository<DocumentShare, Long> {

    // Returns the newest active share, even if old duplicates exist.
    Optional<DocumentShare>
    findFirstByDocumentIdAndRecipientIdAndRevokedAtIsNullOrderBySharedAtDescIdDesc(
            Long documentId,
            Long recipientId
    );

    // Returns every active share for duplicate handling.
    List<DocumentShare>
    findAllByDocumentIdAndRecipientIdAndRevokedAtIsNullOrderBySharedAtDescIdDesc(
            Long documentId,
            Long recipientId
    );

    List<DocumentShare>
    findAllByRecipientIdAndRevokedAtIsNull(Long recipientId);

    List<DocumentShare>
    findAllByDocumentIdAndRevokedAtIsNull(Long documentId);
    default Optional<DocumentShare>
    findByDocumentIdAndRecipientIdAndRevokedAtIsNull(
            Long documentId,
            Long recipientId) {

        return findFirstByDocumentIdAndRecipientIdAndRevokedAtIsNullOrderBySharedAtDescIdDesc(
                documentId, recipientId);
    }
}