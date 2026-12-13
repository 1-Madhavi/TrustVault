TrustVault – AI Prompts and Assistance Disclosure

1. Purpose

This document records the types of AI assistance used during the development of TrustVault. AI was used as a development-support tool. The project code was reviewed, adapted, executed and tested during implementation.

2. Areas Where AI Assistance Was Used

Backend Development

- Understanding Spring Boot project structure.
- Troubleshooting Java compilation and runtime errors.
- Reviewing Spring Security configuration.
- Understanding authentication, sessions and authorization.
- Reviewing document-sharing and revocation logic.

Database and Migrations

- Understanding database schema design.
- Setting up Flyway database migrations.
- Reviewing Hibernate schema validation.
- Troubleshooting MySQL configuration.

Security

- Understanding password hashing, CSRF, CORS and session security.
- Reviewing server-side document permission checks.
- Identifying possible unauthorized access scenarios.
- Planning security tests and threat documentation.

Testing

- Creating and debugging automated tests for document access.
- Understanding Mockito stubbing errors.
- Running Maven tests and interpreting their results.

Frontend and Deployment

- Debugging React and CSS issues.
- Reviewing frontend-backend integration.
- Troubleshooting deployment and configuration problems.
- Improving project documentation.

3. Example Prompts Used

Examples of prompts used during development include:

1. "Explain how to implement secure document sharing using Java Spring Boot and MySQL."
2. "Help review Spring Security session management and CSRF configuration."
3. "How can I ensure a revoked document share cannot access a document through an old URL?"
4. "Help create unit tests for document ownership, VIEW permission, DOWNLOAD permission and revoked shares using Mockito."
5. "Explain how to configure Flyway migrations for an existing MySQL database without losing existing records."
6. "Help troubleshoot Maven test failures and explain the cause."
7. "Review potential security threats for a private document-sharing application."

4. Human Review and Verification

AI-generated suggestions were not treated as automatically correct. Development decisions and changes were reviewed and adapted to the existing project.

Verification included:

- Running Maven automated tests.
- Checking database migration status.
- Checking that existing database records remained present.
- Reviewing backend authorization logic.
- Reviewing deployment configuration.

5. Limitations

AI assistance does not guarantee that the application is free from security vulnerabilities. Automated tests cover only specific scenarios. Manual security testing and deployed end-to-end verification are also necessary.

6. Declaration

AI was used as a supporting tool for learning, debugging, code review assistance, testing guidance and documentation. The developer remains responsible for understanding, reviewing, testing and explaining the final implementation.