import { useEffect, useState } from 'react';
import './App.css';

const API =
    import.meta.env.PROD
        ? '/api'
        : 'http://localhost:8080/api';

async function apiRequest(endpoint, options = {}) {
    const method = (options.method || 'GET').toUpperCase();

    const headers = {
        ...(options.body instanceof FormData
            ? {}
            : options.body
                ? { 'Content-Type': 'application/json' }
                : {}),
        ...options.headers,
    };

    // Get CSRF token for requests that change data
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        const csrfResponse = await fetch(`${API}/auth/csrf`, {
            method: 'GET',
            credentials: 'include',
        });

        if (!csrfResponse.ok) {
            throw new Error('Unable to obtain CSRF security token.');
        }

        const csrfData = await csrfResponse.json();
        headers['X-CSRF-TOKEN'] = csrfData.token;
    }

    const response = await fetch(`${API}${endpoint}`, {
    ...options,
            method,
            credentials: 'include',
            headers,
    });

    const contentType = response.headers.get('content-type');

    const data = contentType?.includes('application/json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        throw new Error(
            typeof data === 'string'
                ? data
                : data.message || data.error || 'Request failed'
        );
    }

    return data;
}



function App() {
    const [authenticated, setAuthenticated] = useState(false);
    const [showWelcome, setShowWelcome] = useState(true);
    const[loading, setLoading] = useState(false);

    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [user, setUser] = useState(null);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('success');

    const [selectedSection, setSelectedSection] = useState('documents');

    const [documents, setDocuments] = useState([]);
    const [sharedDocuments, setSharedDocuments] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);

    const [selectedFile, setSelectedFile] = useState(null);
    const [shareDocumentId, setShareDocumentId] = useState('');
    const [recipientEmail, setRecipientEmail] = useState('');
    const [permission, setPermission] = useState('VIEW');

    const [notifications, setNotifications] = useState([]);

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
    };

    const clearMessage = () => {
        setMessage('');
    };


    const handleSubmit = async (event) => {
        event.preventDefault();

        setLoading(true);
        clearMessage();

        try {
            if (isLogin) {
                // LOGIN
                const result = await apiRequest('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                });

                setUser(result.user || { email });
                setAuthenticated(true);
                setShowWelcome(false);
                setPassword('');

                showMessage('Login successful.');
            } else {
                // REGISTRATION
                await apiRequest('/auth/register', {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                });

                setPassword('');
                setIsLogin(true);

                showMessage('Registration successful! Please login with your new account.');
            }
        } catch (error) {
            showMessage(error.message || 'Something went wrong. Please try again.', 'error');
        } finally {
            setLoading(false);
        }
    };
    const handleLogout = async () => {
        try {
            await apiRequest('/auth/logout', { method: 'POST' });
        } catch (error) {
            console.error('Logout error:', error);
        }

        setAuthenticated(false);
        setUser(null);
        setShowWelcome(true);
        setDocuments([]);
        setSharedDocuments([]);
        setAuditLogs([]);
        setPassword('');
        showMessage('You have logged out.');
    };

    const loadDashboard = async () => {
        try {
            const result = await apiRequest('/documents/my');

            const myDocs = Array.isArray(result)
                ? result
                : result.documents || [];

            // Load active shares for each owned document
            const docsWithShares = await Promise.all(
                myDocs.map(async (doc) => {
                    try {
                        const shares = await apiRequest(
                            `/documents/${doc.id}/shares`
                        );

                        return {
                            ...doc,
                            shares: Array.isArray(shares) ? shares : []
                        };
                    } catch (error) {
                        console.error(
                            `Could not load shares for document ${doc.id}:`,
                            error
                        );

                        return { ...doc, shares: [] };
                    }
                })
            );

            setDocuments(docsWithShares);

        } catch (error) {
            showMessage(
                'Could not load your documents: ' + error.message,
                'error'
            );
        }

        try {
            const result = await apiRequest('/documents/shared-with-me');

            setSharedDocuments(
                Array.isArray(result) ? result : []
            );

        } catch (error) {
            showMessage(
                'Could not load shared documents: ' + error.message,
                'error'
            );
        }

        try {
            const result = await apiRequest('/audit/my');

            setAuditLogs(
                Array.isArray(result) ? result : []
            );

        } catch (error) {
            showMessage(
                'Could not load audit logs: ' + error.message,
                'error'
            );
        }
    };

    useEffect(() => {
        if (authenticated) {
            setMessage('');
            setMessageType('');
            loadDashboard();
        }
    }, [authenticated]);

    const handleUpload = async (event) => {
        event.preventDefault();

        if (!selectedFile) {
            showMessage('Please select a document.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('file', selectedFile);

        setLoading(true);

        try {
            const result = await apiRequest('/documents/upload', {
                method: 'POST',
                body: formData
            });

            showMessage('Document uploaded successfully.', 'success');

            setSelectedFile(null);
            event.target.reset();

            await loadDashboard();

        } catch (error) {
            showMessage('Upload failed: ' + error.message, 'error');
            console.error('Upload error:', error);
        } finally {
            setLoading(false);
        }
    };


    const handleShare = async (event) => {
        event.preventDefault();

        if (!shareDocumentId) {
            showMessage('Please select a document.', 'error');
            return;
        }

        try {
            await apiRequest(`/documents/${shareDocumentId}/share`, {
                method: 'POST',
                body: JSON.stringify({
                    recipientEmail,
                    permission
                })
            });

            showMessage('Document shared successfully.');
            setRecipientEmail('');
            setShareDocumentId('');

            await loadDashboard();
        } catch (error) {
            showMessage(error.message, 'error');
        }
    };


    const handleRevoke = async (documentId, shareId) => {
        if (!window.confirm('Are you sure you want to revoke access?')) {
            return;
        }

        try {
            await apiRequest(
                `/documents/${documentId}/revoke/${shareId}`,
                {
                    method: 'POST'
                }
            );

            showMessage('Document access revoked successfully.');
            await loadDashboard();
        } catch (error) {
            showMessage(error.message, 'error');
        }
    };


    const handleViewShared = async (documentId) => {
        if (!documentId) {
            alert("Document ID is missing.");
            return;
        }

        const newTab = window.open("about:blank", "_blank");

        try {
            const response = await fetch(
                `${API}/documents/${documentId}/view`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Unable to view document.");
            }

            const blob = await response.blob();
            const fileURL = URL.createObjectURL(blob);

            if (newTab) {
                newTab.location.href = fileURL;
            } else {
                window.open(fileURL, "_blank");
            }

            setTimeout(() => URL.revokeObjectURL(fileURL), 60000);

        } catch (error) {
            if (newTab) {
                newTab.close();
            }
            alert(error.message || "Unable to view shared document.");
        }
    };

    const handleDownloadShared = async (documentId) => {
        try {
            const response = await fetch(
                `${API}/documents/${documentId}/download`,
            { credentials: 'include' }
        );

            if (!response.ok) {
                throw new Error('Unable to download this document.');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');

            link.href = url;
            link.download = 'TrustVault-document';
            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);
        } catch (error) {
            showMessage(error.message, 'error');
        }
    };

    const verifyAuditChain = async () => {
        try {
            const result = await apiRequest('/audit/verify');

            showMessage(
                result.message || 'Audit verification completed.'
            );
        } catch (error) {
            showMessage(error.message, 'error');
        }
    };

    // Welcome landing page
    if (!authenticated && showWelcome) {
        return (
            <div className="landing-page">
                <nav className="landing-navbar">
                    <div className="landing-logo">
                        🛡️ <span>TrustVault</span>
                    </div>

                    <div className="landing-nav-links">
                        <a href="#home">Home</a>
                        <a href="#features">Features</a>
                        <a href="#security">Security</a>

                        <button
                            onClick={() => {
                                setIsLogin(true);
                                setShowWelcome(false);
                                clearMessage();
                            }}
                        >
                            Login
                        </button>

                        <button
                            className="landing-login"
                            onClick={() => {
                                setIsLogin(false);
                                setShowWelcome(false);
                                clearMessage();
                            }}
                        >
                            Get Started
                        </button>
                    </div>
                </nav>
                <section className="landing-hero"id="home">
                    <div className="landing-hero-content">
            <span className="landing-badge">
              Secure Document Sharing
            </span>

                        <h1>
                            Your Digital World.
                            <br />
                            Protected.
                        </h1>

                        <p>
                            Store, share, and protect your important documents
                            with secure access permissions and activity tracking.
                        </p>

                        <div className="landing-buttons">
                            <button
                                className="landing-primary"
                                onClick={() => {
                                    setIsLogin(false);
                                    setShowWelcome(false);
                                    clearMessage();
                                }}
                            >
                                Get Started
                            </button>

                            <button
                                className="landing-secondary"
                                onClick={() => {
                                    setIsLogin(true);
                                    setShowWelcome(false);
                                    clearMessage();
                                }}
                            >
                                Login
                            </button>
                        </div>
                    </div>

                    <div className="landing-visual">
                        <div className="landing-glow"></div>
                        <div className="landing-shield">🛡️</div>
                        <div className="landing-file-card">
                            <span>📄</span>
                            <div>
                                <strong>Private Documents</strong>
                                <p>Protected in your vault</p>
                            </div>
                        </div>
                    </div>
                </section>


                <section className="landing-features" id="features">
                    <div className="features-heading">
                        <span className="landing-badge">POWERFUL FEATURES</span>
                        <h2>Security You Can Trust</h2>
                        <p>Everything you need to manage and share your documents securely.</p>
                    </div>

                    <div className="landing-feature-grid">
                        <div className="landing-feature-card">
                            <div className="feature-icon">📁</div>
                            <h3>Secure Upload</h3>
                            <p>Upload and manage your personal documents in one private space.</p>
                        </div>

                        <div className="landing-feature-card">
                            <div className="feature-icon">🔗</div>
                            <h3>Smart Sharing</h3>
                            <p>Share documents with selected users using controlled permissions.</p>
                        </div>

                        <div className="landing-feature-card">
                            <div className="feature-icon">🔐</div>
                            <h3>Access Control</h3>
                            <p>Manage who can view or download your shared documents.</p>
                        </div>

                        <div className="landing-feature-card">
                            <div className="feature-icon">📜</div>
                            <h3>Audit Trail</h3>
                            <p>Review recorded security activities and verify the audit chain.</p>
                        </div>
                    </div>
                </section>

                <section className="how-it-works" id="how-it-works">
                    <div className="features-heading">
                        <span className="landing-badge">SIMPLE AND SECURE</span>
                        <h2>How TrustVault Works</h2>
                        <p>Protect your documents in three simple steps.</p>
                    </div>

                    <div className="how-steps">
                        <div className="how-step">
                            <div className="step-number">01</div>
                            <div className="step-icon">📤</div>
                            <h3>Upload</h3>
                            <p>Upload your documents to your private storage.</p>
                        </div>

                        <div className="step-connector">→</div>

                        <div className="how-step">
                            <div className="step-number">02</div>
                            <div className="step-icon">🤝</div>
                            <h3>Share</h3>
                            <p>Choose a recipient and set their access permission.</p>
                        </div>

                        <div className="step-connector">→</div>

                        <div className="how-step">
                            <div className="step-number">03</div>
                            <div className="step-icon">🛡️</div>
                            <h3>Protect</h3>
                            <p>Manage access and review your document activity.</p>
                        </div>
                    </div>
                </section>

                <section className="security-section" id="security">
                    <div className="security-content">
                        <span className="landing-badge">YOUR SECURITY MATTERS</span>

                        <h2>Your Documents. Your Permissions. Your Control.</h2>

                        <p className="security-description">
                            TrustVault helps protect your documents with controlled sharing,
                            server-side access checks and a tamper-evident audit trail.
                        </p>

                        <div className="security-points">
                            <div className="security-point">
                                <span>🔒</span>
                                <div>
                                    <h3>Private Document Access</h3>
                                    <p>Documents are managed through authenticated user access.</p>
                                </div>
                            </div>

                            <div className="security-point">
                                <span>🛡️</span>
                                <div>
                                    <h3>Permission-Based Sharing</h3>
                                    <p>Control whether recipients can view or download shared documents.</p>
                                </div>
                            </div>

                            <div className="security-point">
                                <span>📜</span>
                                <div>
                                    <h3>Tamper-Evident Audit Trail</h3>
                                    <p>Recorded security activities can be checked through audit-chain verification.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <footer className="landing-footer">
                    <div className="footer-content">
                        <div className="footer-brand">
                            <div className="landing-logo">🛡️ <span>TrustVault</span></div>
                            <p>Your digital documents, protected with control and confidence.</p>
                        </div>

                        <div className="footer-links">
                            <div>
                                <h4>Explore</h4>
                                <a href="#home">Home</a>
                                <a href="#features">Features</a>
                                <a href="#how-it-works">How It Works</a>
                            </div>

                            <div>
                                <h4>Security</h4>
                                <a href="#security">Access Control</a>
                                <a href="#security">Audit Protection</a>
                            </div>
                        </div>
                    </div>

                    <div className="footer-bottom">
                        <p>© 2026 TrustVault. All rights reserved.</p>
                        <p>Secure Document Sharing Platform</p>
                    </div>
                </footer>
            </div>
        );
    }

    // Dashboard
    if (authenticated) {
        return (
            <div className="app-shell">
                <aside className="sidebar">
                    <div className="sidebar-logo">
                        🛡️ TrustVault
                    </div>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('documents');
                    }}>
                        My Documents
                    </button>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('upload');
                    }}>
                        Upload Document
                    </button>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('share');
                    }}>
                        Share Document
                    </button>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('shared');
                    }}>
                        Shared With Me
                    </button>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('audit');
                    }}>
                        Security Audit
                    </button>

                    <button onClick={() => {
                        setMessage('');
                        setMessageType('');
                        setSelectedSection('profile');
                    }}>
                        My Profile
                    </button>

                    <button onClick={handleLogout}>
                        Logout
                    </button>



                </aside>

                <main className="dashboard-main">
                    <header className="dashboard-header">
                        <h1>TrustVault Dashboard</h1>
                        <span>{user?.email || email}</span>
                    </header>

                    <section className="dashboard-hero">
                        <div className="hero-content">
                            <span className="hero-label">YOUR SECURE WORKSPACE</span>
                            <h2>Welcome to TrustVault</h2>
                            <p>
                                Your documents, protected and under your control.
                                Share securely and manage access with confidence.
                            </p>
                            <div className="hero-security-status">
                                <span className="status-dot"></span>
                                Your secure workspace is ready
                            </div>
                        </div>

                        <div className="hero-art">
                            <div className="hero-glow"></div>
                            <div className="hero-shield">🛡️</div>
                            <div className="hero-lock">🔒</div>
                            <div className="hero-file">📄</div>
                        </div>
                    </section>

                    {message && (
                        <div className={`message-banner ${messageType}`}>
                            {message}
                        </div>
                    )}

                    {/* Part 2B continues here */}

                    {selectedSection === 'documents' && (
                        <section className="content-section">
                            <h2>My Documents</h2>

                            {documents.length === 0 ? (
                                <p>No documents uploaded yet.</p>
                            ) : (
                                <div className="document-list">
                                    {documents.map((doc) => (
                                        <div className="document-card" key={doc.documentId}>
                                            <h3>{doc.fileName || doc.filename}</h3>
                                            <p>Document ID: {doc.id}</p>

                                            <button
                                                onClick={() => {
                                                    setShareDocumentId(String(doc.id));
                                                    setSelectedSection('share');
                                                }}
                                            >
                                                Share
                                            </button>

                                            {doc.shares?.map((share) => (
                                                <div key={share.Id}>
                                                    <p>Shared with: {share.recipientEmail}</p>
                                                    <p>Permission: {share.permission}</p>
                                                    <button onClick={() => handleRevoke(doc.id, share.shareId)}>
                                                        Revoke Access
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {selectedSection === 'upload' && (
                        <section className="content-section">
                            <h2>Upload Document</h2>

                            <form onSubmit={handleUpload}>
                                <input
                                    type="file"
                                    onChange={(e) => setSelectedFile(e.target.files[0])}
                                    required
                                />

                                <button type="submit" disabled={loading}>
                                    Upload Document
                                </button>
                            </form>
                        </section>
                    )}

                    {selectedSection === 'share' && (
                        <section className="content-section">
                            <h2>Share Document</h2>

                            <form onSubmit={handleShare}>
                                <label>Select Document</label>
                                <select
                                    value={shareDocumentId}
                                    onChange={(e) => setShareDocumentId(e.target.value)}
                                    required
                                >
                                    <option value="">Select a document</option>
                                    {documents.map((doc) => (
                                        <option key={doc.id} value={doc.id}>
                                            {doc.originalFilename || doc.filename || doc.fileName}
                                        </option>
                                    ))}
                                </select>

                                <label>Recipient Email</label>
                                <input
                                    type="email"
                                    value={recipientEmail}
                                    onChange={(e) => setRecipientEmail(e.target.value)}
                                    placeholder="Recipient email"
                                    required
                                />

                                <label>Permission</label>
                                <select
                                    value={permission}
                                    onChange={(e) => setPermission(e.target.value)}
                                >
                                    <option value="VIEW">View only</option>
                                    <option value="DOWNLOAD">Download</option>
                                </select>

                                <button type="submit" disabled={loading}>
                                    Share Document
                                </button>
                            </form>
                        </section>
                    )}

                    {selectedSection === 'shared' && (
                        <section className="content-section">
                            <h2>Shared With Me</h2>

                            {sharedDocuments.length === 0 ? (
                                <p>No documents have been shared with you.</p>
                            ) : (
                                <div className="document-list">
                                    {sharedDocuments.map((doc) => (
                                        <div className="document-card" key={doc.documentId}>
                                            <h3>{doc.filename || doc.fileName}</h3>
                                            <p>Owner: {doc.ownerEmail}</p>
                                            <p>Permission: {doc.permission}</p>

                                            <button
                                                onClick={() => handleViewShared(doc.documentId)}
                                                disabled={!doc.documentId}
                                            >
                                                View
                                            </button>

                                            {doc.permission?.toUpperCase() === 'DOWNLOAD' && (
                                                <button
                                                    onClick={() => handleDownloadShared(doc.documentId)}
                                                    disabled={!doc.documentId}
                                                >
                                                    Download
                                                </button>
                                            )}
                                        </div>
                                    ))}


                                </div>
                            )}
                        </section>
                    )}

                    {selectedSection === 'audit' && (
                        <section className="content-section">
                            <h2>Security Audit</h2>

                            <button onClick={verifyAuditChain}>
                                Verify Audit Chain
                            </button>

                            {auditLogs.map((log) => {
                                const auditDate = new Date(log.timestamp);

                                return (
                                    <div className="audit-card" key={log.id}>
                                        <p>
                                            <strong>Action:</strong> {log.action}
                                        </p>

                                        <p>
                                            <strong>Date:</strong>{" "}
                                            {auditDate.toLocaleDateString('en-GB')}
                                        </p>

                                        <p>
                                            <strong>Time:</strong>{" "}
                                            {auditDate.toLocaleTimeString('en-IN', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                second: '2-digit',
                                                hour12: true,
                                            })}
                                        </p>
                                    </div>
                                );
                            })}
                        </section>
                    )}

                    {selectedSection === 'profile' && (
                        <section className="content-section">
                            <h2>My Profile</h2>
                            <p>Email: {user?.email || email}</p>
                        </section>
                    )}

                    <footer className="dashboard-footer">
                        TrustVault — Secure Document Sharing
                    </footer>
                </main>
            </div>


        );
    }

    // Login and registration screen
    return (
        <div className="auth-page">
            <div className="auth-card">
            <div className="auth-logo">
                <span>🛡️</span>
                <h1>TrustVault</h1>
            </div>

            <h2>{isLogin ? 'Welcome Back!' : 'Create Your Account'}</h2>

            <p>
                {isLogin
                    ? 'Login to access your secure documents.'
                    : 'Register to start using TrustVault securely.'}
            </p>

            {message && (
                <div className={`message-banner ${messageType}`}>
                    {message}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <label htmlFor="email">Email Address</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                />

                <label htmlFor="password">Password</label>
                <div className="password-field">
                    <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                    />


                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                        {showPassword ? (
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A11 11 0 0121 12a11 11 0 01-3.2 4.5M6.2 6.2A11 11 0 003 12s3.3 7 9 7a9.5 9.5 0 003.2-.6" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        )}
                    </button>

                </div>

                <button type="submit" disabled={loading}>
                    {loading
                        ? 'Please wait...'
                        : isLogin
                            ? 'Login'
                            : 'Create Account'}
                </button>
            </form>

            {/*<p className="auth-switch">*/}
            {/*    {isLogin*/}
            {/*        ? "Don't have an account?"*/}
            {/*        : 'Already have an account?'}*/}

            {/*    <button*/}
            {/*        type="button"*/}
            {/*        onClick={() => {*/}
            {/*            setIsLogin(!isLogin);*/}
            {/*            setPassword('');*/}
            {/*            clearMessage();*/}
            {/*        }}*/}
            {/*    >*/}
            {/*        {isLogin ? 'Register' : 'Login'}*/}
            {/*    </button>*/}
            {/*</p>*/}

            {/*<button*/}
            {/*    type="button"*/}
            {/*    onClick={() => {*/}
            {/*        setShowWelcome(true);*/}
            {/*        clearMessage();*/}
            {/*    }}*/}
            {/*>*/}
            {/*    ← Back to Welcome Page*/}
            {/*</button>*/}
                <div className="auth-actions">
                    <p className="auth-switch">
                        {isLogin
                            ? "Don't have an account?"
                            : 'Already have an account?'}

                        <button
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setPassword('');
                                clearMessage();
                            }}
                        >
                            {isLogin ? 'Register' : 'Login'}
                        </button>
                    </p>

                    <button
                        type="button"
                        className="back-welcome-button"
                        onClick={() => {
                            setShowWelcome(true);
                            clearMessage();
                        }}
                    >
                        ← Back to Welcome Page
                    </button>
                </div>

        </div>
            </div>
    );
}

export default App;
