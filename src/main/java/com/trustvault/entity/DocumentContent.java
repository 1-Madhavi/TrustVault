package com.trustvault.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "document_contents")
public class DocumentContent {

    @Id
    @Column(name = "document_id")
    private Long documentId;

    @Lob
    @Column(name = "file_data", nullable = false,
            columnDefinition = "LONGBLOB")
    private byte[] fileData;

    public DocumentContent() {
    }

    public DocumentContent(Long documentId, byte[] fileData) {
        this.documentId = documentId;
        this.fileData = fileData;
    }

    public Long getDocumentId() {
        return documentId;
    }

    public void setDocumentId(Long documentId) {
        this.documentId = documentId;
    }

    public byte[] getFileData() {
        return fileData;
    }

    public void setFileData(byte[] fileData) {
        this.fileData = fileData;
    }
}