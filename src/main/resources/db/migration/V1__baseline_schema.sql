CREATE TABLE users (
                       id BIGINT NOT NULL AUTO_INCREMENT,
                       created_at DATETIME(6) NOT NULL,
                       email VARCHAR(150) NOT NULL,
                       password_hash VARCHAR(255) NOT NULL,
                       role VARCHAR(20) NOT NULL,
                       PRIMARY KEY (id),
                       UNIQUE KEY UK6dotkott2kjsp8vw4d0m25fb7 (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE documents (
                           id BIGINT NOT NULL AUTO_INCREMENT,
                           content_type VARCHAR(150) NOT NULL,
                           created_at DATETIME(6) NOT NULL,
                           file_size BIGINT NOT NULL,
                           original_filename VARCHAR(255) NOT NULL,
                           owner_id BIGINT NOT NULL,
                           storage_key VARCHAR(100) NOT NULL,
                           PRIMARY KEY (id),
                           UNIQUE KEY UKroovvton9sr1qfi8i88ya6euc (storage_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE document_shares (
                                 id BIGINT NOT NULL AUTO_INCREMENT,
                                 document_id BIGINT NOT NULL,
                                 owner_id BIGINT NOT NULL,
                                 permission VARCHAR(20) NOT NULL,
                                 recipient_id BIGINT NOT NULL,
                                 revoked_at DATETIME(6) DEFAULT NULL,
                                 shared_at DATETIME(6) NOT NULL,
                                 PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE audit_logs (
                            id BIGINT NOT NULL AUTO_INCREMENT,
                            action VARCHAR(30) NOT NULL,
                            actor_email VARCHAR(150) NOT NULL,
                            actor_id BIGINT NOT NULL,
                            document_id BIGINT DEFAULT NULL,
                            entry_hash VARCHAR(64) NOT NULL,
                            event_time DATETIME(6) NOT NULL,
                            previous_hash VARCHAR(64) NOT NULL,
                            PRIMARY KEY (id),
                            UNIQUE KEY UKa33n2vb9ssgoisf028vfsg4lt (entry_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;