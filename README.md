TrustVault – Secure Document Sharing System

TrustVault is a secure document-sharing application developed using Java Spring Boot, MySQL, and React. It allows users to upload private documents, share them with other registered users, control access permissions, and revoke access when required.

Features

- User registration and login.
- Secure document upload and private storage.
- Share documents with other registered users.
- View-only and download permissions.
- Revoke document-sharing access.
- Server-side authorization for document access.
- Audit logging of important security activities.
- SHA-256 hash-based audit-chain integrity verification.

Technology Stack

Backend

- Java
- Spring Boot
- Spring Security
- Spring Data JPA / Hibernate
- MySQL

Frontend

- React
- Vite
- JavaScript
- CSS

Tools

- IntelliJ IDEA
- MySQL Workbench
- Postman
- Git and GitHub

Project Structure

TrustVault/
├── src/
│   └── main/
│       ├── java/com/trustvault/
│       └── resources/
├── trustvault-frontend/
├── application.properties.example
└── README.md

Setup Instructions

1. Clone the Repository

git clone https://github.com/1-Madhavi/TrustVault.git
cd TrustVault

2. Configure MySQL

Create the database:

CREATE DATABASE trustvault_db;

3. Configure Backend

Create your local "application.properties" file under:

"src/main/resources/application.properties"

Use "application.properties.example" as a reference and enter your own MySQL credentials.

Do not upload your actual database password or private documents to GitHub.

4. Run Backend

Open the project in IntelliJ IDEA and run the main Spring Boot application.

Backend URL:

"http://localhost:8080"

5. Run Frontend

Open a terminal in the frontend folder:

cd trustvault-frontend
npm install
npm run dev

Frontend URL:

"http://localhost:5173"

Audit Integrity

TrustVault maintains an audit trail of security-related activities. Each audit record uses SHA-256 hashing and links to the previous record. The application verifies the audit chain to detect unauthorized changes to recorded entries.

Security

- Uploaded documents are stored privately on the server.
- Document permissions are checked on the backend.
- Revoked shares cannot be used to access documents.
- Database credentials and private uploaded files are excluded from Git tracking.

Author

Developed as a Java Full Stack project using Spring Boot, MySQL, and React.