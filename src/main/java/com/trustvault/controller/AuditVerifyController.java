package com.trustvault.controller;

import com.trustvault.service.AuditService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/audit")
public class AuditVerifyController {

    private final AuditService auditService;

    public AuditVerifyController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping("/verify")
    public Map<String, Object> verifyAudit() {
        boolean valid = auditService.verifyIntegrity();

        return Map.of(
                "integrityValid", valid,
                "message", valid
                        ? "Audit chain is valid."
                        : "Audit chain integrity check failed."
        );
    }
}