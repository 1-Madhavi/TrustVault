TrustVault – Threat Model

1. Purpose

TrustVault is a secure document-sharing application. This document identifies potential security threats, their impact, and the controls implemented to reduce risk.

2. Assets to Protect

- User account credentials.
- Uploaded private documents.
- Document ownership and sharing permissions.
- User sessions and authentication tokens/cookies.
- Audit records and their integrity.
- Database credentials and application configuration.

3. Threats and Mitigations

Threat| Potential Impact| Mitigation
Unauthorized document access| Private documents exposed| Backend checks authenticated user identity, ownership and active sharing permissions.
Access after revocation| Former recipient accesses a document| Access is checked against the current active share record on every request.
Unauthorized download| View-only recipient downloads a file| Download permission is checked separately on the backend.
Account password exposure| Account compromise| Passwords are stored using BCrypt password hashing.
Session misuse| Unauthorized account access| Server-side session management and session-fixation protection.
Cross-site request forgery| Unauthorized actions using a user's session| Spring Security CSRF protection is enabled.
Malicious file access| Exposure of server files| Files use generated storage keys and private server-side storage.
Audit record tampering| Loss of accountability| SHA-256 hash-linked audit records and integrity verification.
Database credential exposure| Unauthorized database access| Credentials should be supplied through environment variables and excluded from source control.
Cross-origin abuse| Unauthorized browser-based requests| CORS is restricted to configured frontend origins.

4. Authorization Rules

- Documents are private by default.
- Only the document owner or an authorized recipient can access a document.
- VIEW permission allows viewing but not downloading.
- DOWNLOAD permission allows downloading.
- Revoked shares must not grant access.
- The backend obtains the authenticated identity from Spring Security rather than trusting an email supplied by the frontend.

5. Security Tests

The current automated document-access tests cover:

1. Owner can view a document.
2. Recipient with VIEW permission can view a document.
3. Recipient with VIEW permission cannot download.
4. Revoked share cannot access a document.
5. Unrelated user cannot access a document.

The application context test also verifies that the Spring Boot application starts successfully.

6. Residual Risks and Limitations

- Automated service tests do not replace end-to-end security testing against the deployed application.
- Session, CSRF, CORS and logout behavior require separate integration verification.
- File upload validation and malicious file handling require additional security testing.
- Audit-chain verification detects certain modifications but does not independently prevent a privileged database administrator from altering records and recomputing hashes.
- Production database credentials, persistent file storage, HTTPS and deployment configuration must be maintained securely.

7. Security Testing Policy

Security claims should only be considered verified when supported by implementation review or reproducible tests. Any unverified control must be treated as a remaining verification task.

8. Conclusion

TrustVault uses backend authorization, private file storage, password hashing, session security and hash-linked audit records to reduce document-sharing risks. Security testing and deployment verification remain necessary to establish the effectiveness of these controls.