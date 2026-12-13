package com.trustvault.service;

import com.trustvault.entity.AppUser;
import com.trustvault.entity.Document;
import com.trustvault.entity.DocumentContent;
import com.trustvault.entity.DocumentShare;
import com.trustvault.repository.DocumentContentRepository;
import com.trustvault.repository.DocumentRepository;
import com.trustvault.repository.DocumentShareRepository;
import com.trustvault.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DocumentAccessServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private DocumentRepository documentRepository;

    @Mock
    private DocumentShareRepository shareRepository;

    @Mock
    private DocumentContentRepository contentRepository;

    @Mock
    private AuditService auditService;

    @Mock
    private AppUser user;

    @Mock
    private Document document;

    @Mock
    private DocumentShare share;

    private DocumentAccessService accessService;

    private final byte[] testFile = "test document".getBytes();

    @BeforeEach
    void setUp() {
        accessService = new DocumentAccessService(
                userRepository,
                documentRepository,
                shareRepository,
                contentRepository,
                auditService
        );
    }

    @Test
    void ownerCanViewDocument() {
        when(userRepository.findByEmail("owner@test.com"))
                .thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(1L);

        when(documentRepository.findById(10L))
                .thenReturn(Optional.of(document));
        when(document.getOwnerId()).thenReturn(1L);

        when(contentRepository.findById(10L))
                .thenReturn(Optional.of(
                        new DocumentContent(10L, testFile)));

        byte[] result = accessService.accessDocument(
                10L, "owner@test.com", false
        );

        assertArrayEquals(testFile, result);
        verify(auditService).record("owner@test.com", "VIEW", 10L);

        verify(shareRepository, never())
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(
                        anyLong(), anyLong());
    }

    @Test
    void recipientWithViewPermissionCanViewDocument() {
        when(userRepository.findByEmail("viewer@test.com"))
                .thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(2L);

        when(documentRepository.findById(10L))
                .thenReturn(Optional.of(document));
        when(document.getOwnerId()).thenReturn(1L);

        when(shareRepository
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(10L, 2L))
                .thenReturn(Optional.of(share));

        when(contentRepository.findById(10L))
                .thenReturn(Optional.of(
                        new DocumentContent(10L, testFile)));

        byte[] result = accessService.accessDocument(
                10L, "viewer@test.com", false
        );

        assertArrayEquals(testFile, result);
        verify(auditService).record("viewer@test.com", "VIEW", 10L);
    }

    @Test
    void recipientWithViewPermissionCannotDownload() {
        when(userRepository.findByEmail("viewer@test.com"))
                .thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(2L);

        when(documentRepository.findById(10L))
                .thenReturn(Optional.of(document));
        when(document.getOwnerId()).thenReturn(1L);

        when(shareRepository
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(10L, 2L))
                .thenReturn(Optional.of(share));

        when(share.getPermission()).thenReturn("VIEW");

        assertThrows(IllegalArgumentException.class, () ->
                accessService.accessDocument(
                        10L, "viewer@test.com", true));

        verify(contentRepository, never()).findById(anyLong());
        verify(auditService, never()).record(
                anyString(), anyString(), any());
    }

    @Test
    void revokedShareCannotAccessDocument() {
        when(userRepository.findByEmail("viewer@test.com"))
                .thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(2L);

        when(documentRepository.findById(10L))
                .thenReturn(Optional.of(document));
        when(document.getOwnerId()).thenReturn(1L);

        when(shareRepository
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(10L, 2L))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () ->
                accessService.accessDocument(
                        10L, "viewer@test.com", false));

        verify(contentRepository, never()).findById(anyLong());
        verify(auditService, never()).record(
                anyString(), anyString(), any());
    }

    @Test
    void unrelatedUserCannotAccessDocument() {
        when(userRepository.findByEmail("stranger@test.com"))
                .thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(3L);

        when(documentRepository.findById(10L))
                .thenReturn(Optional.of(document));
        when(document.getOwnerId()).thenReturn(1L);

        when(shareRepository
                .findByDocumentIdAndRecipientIdAndRevokedAtIsNull(10L, 3L))
                .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () ->
                accessService.accessDocument(
                        10L, "stranger@test.com", false));

        verify(contentRepository, never()).findById(anyLong());
        verify(auditService, never()).record(
                anyString(), anyString(), any());
    }
}