package com.trustvault.repository;

import com.trustvault.entity.DocumentContent;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentContentRepository
        extends JpaRepository<DocumentContent, Long> {
}