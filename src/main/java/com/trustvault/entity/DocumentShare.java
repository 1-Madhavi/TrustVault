package com.trustvault.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "document_shares")
public class DocumentShare {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long documentId;

    @Column(nullable = false)
    private Long ownerId;

    @Column(nullable = false)
    private Long recipientId;

    @Column(nullable = false, length = 20)
    private String permission;

    @Column(nullable = false)
    private LocalDateTime sharedAt;

    private LocalDateTime revokedAt;

    @PrePersist
    protected void onCreate() {
        sharedAt = LocalDateTime.now();
    }

    public DocumentShare() {
    }

    public Long getId() { return id; }

    public Long getDocumentId() { return documentId; }
    public void setDocumentId(Long documentId) {
        this.documentId = documentId;
    }

    public Long getOwnerId() { return ownerId; }
    public void setOwnerId(Long ownerId) {
        this.ownerId = ownerId;
    }

    public Long getRecipientId() { return recipientId; }
    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public String getPermission() { return permission; }
    public void setPermission(String permission) {
        this.permission = permission;
    }

    public LocalDateTime getSharedAt() { return sharedAt; }

    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) {
        this.revokedAt = revokedAt;
    }
}