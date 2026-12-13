CREATE TABLE document_contents (
                                   document_id BIGINT NOT NULL,
                                   file_data LONGBLOB NOT NULL,
                                   PRIMARY KEY (document_id),
                                   CONSTRAINT fk_document_contents_document
                                       FOREIGN KEY (document_id)
                                           REFERENCES documents(id)
                                           ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;