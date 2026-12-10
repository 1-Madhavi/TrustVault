package com.trustvault.controller;

import com.trustvault.entity.AppUser;
import com.trustvault.repository.AuditLogRepository;
import com.trustvault.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final AuditLogRepository auditRepository;
    private final UserRepository userRepository;

    public AuditController(AuditLogRepository auditRepository,
                           UserRepository userRepository) {
        this.auditRepository = auditRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/my")
    public List<?> getMyAuditLogs(Authentication authentication) {

        AppUser user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found."));

        return auditRepository.findAllByActorIdOrderByIdDesc(user.getId())
                .stream()
                .map(log -> java.util.Map.of(
                        "id", log.getId(),
                        "action", log.getAction(),
                        "documentId", log.getDocumentId() == null ? 0 : log.getDocumentId(),
                        "timestamp", log.getEventTime().toString(),
                        "entryHash", log.getEntryHash()
                ))
                .toList();
    }
}
