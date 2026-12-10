package com.trustvault.config;

import com.trustvault.service.AuditService;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class AuditIntegrityRunner implements ApplicationRunner {

    private final AuditService auditService;

    public AuditIntegrityRunner(AuditService auditService) {
        this.auditService = auditService;
    }

    @Override
    public void run(ApplicationArguments args) {
        System.out.println("Starting audit integrity verification...");
        auditService.verifyIntegrity();
    }
}
