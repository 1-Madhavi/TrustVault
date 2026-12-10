package com.trustvault.service;

import com.trustvault.entity.AuditLog;
import com.trustvault.entity.AppUser;
import com.trustvault.repository.AuditLogRepository;
import com.trustvault.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;

@Service
public class AuditService {

    private static final String GENESIS = "GENESIS";

    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern(
                    "yyyy-MM-dd'T'HH:mm:ss.SSSSSS"
            );

    private final AuditLogRepository auditRepository;
    private final UserRepository userRepository;

    public AuditService(
            AuditLogRepository auditRepository,
            UserRepository userRepository) {

        this.auditRepository = auditRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public synchronized void record(
            String email,
            String action,
            Long documentId) {

        AppUser actor = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found."));

        // Store timestamps with microsecond precision.
        LocalDateTime time = LocalDateTime.now()
                .truncatedTo(ChronoUnit.MICROS);

        // Continue from the last existing audit record.
        String previousHash = auditRepository
                .findTopByOrderByIdDesc()
                .map(AuditLog::getEntryHash)
                .orElse(GENESIS);

        String data = createData(
                actor.getId(),
                actor.getEmail(),
                action,
                documentId,
                time,
                previousHash
        );

        AuditLog log = new AuditLog();

        log.setActorId(actor.getId());
        log.setActorEmail(actor.getEmail());
        log.setAction(action);
        log.setDocumentId(documentId);
        log.setEventTime(time);
        log.setPreviousHash(previousHash);
        log.setEntryHash(hash(data));

        auditRepository.save(log);

        System.out.println("AUDIT RECORD SAVED");
        System.out.println("TIME: " + time);
        System.out.println("HASH DATA: " + data);
        System.out.println("ENTRY HASH: " + log.getEntryHash());
    }
    @Transactional(readOnly = true)
    public boolean verifyIntegrity() {

        List<AuditLog> logs =
                auditRepository.findAllByOrderByIdAsc();

        String expectedPreviousHash = "GENESIS";

        for (AuditLog log : logs) {

            if (!expectedPreviousHash.equals(log.getPreviousHash())) {
                System.out.println(
                        "Previous hash mismatch at ID: " + log.getId()
                );
                return false;
            }

            LocalDateTime storedTime = log.getEventTime();

            // First check the current microsecond format.
            String data = createData(
                    log.getActorId(),
                    log.getActorEmail(),
                    log.getAction(),
                    log.getDocumentId(),
                    storedTime,
                    log.getPreviousHash()
            );

            boolean valid = hash(data).equals(log.getEntryHash());

            // If it does not match, check the original nanosecond values.
            if (!valid) {

                for (int i = -999; i <= 999; i++) {

                    LocalDateTime candidateTime =
                            storedTime.plusNanos(i);

                    String oldData =
                            log.getActorId() + "|"
                                    + log.getActorEmail() + "|"
                                    + log.getAction() + "|"
                                    + log.getDocumentId() + "|"
                                    + candidateTime + "|"
                                    + log.getPreviousHash();

                    if (hash(oldData).equals(log.getEntryHash())) {
                        valid = true;
                        break;
                    }
                }
            }

            if (!valid) {
                System.out.println(
                        "Entry hash mismatch at ID: " + log.getId()
                );
                return false;
            }

            expectedPreviousHash = log.getEntryHash();
        }

        System.out.println("Audit integrity verified successfully!");

        return true;
    }

    private String createData(
            Long actorId,
            String email,
            String action,
            Long documentId,
            LocalDateTime time,
            String previousHash) {

        String formattedTime = time.format(TIME_FORMAT);

        return actorId + "|"
                + email + "|"
                + action + "|"
                + documentId + "|"
                + formattedTime + "|"
                + previousHash;
    }

    private String hash(String value) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hashBytes = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hashBytes);

        } catch (Exception ex) {

            throw new IllegalStateException(
                    "Unable to create audit hash.", ex
            );
        }
    }
}