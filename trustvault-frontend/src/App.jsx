import { useEffect, useRef, useState } from 'react';
import './App.css';

const API = 'https://trustvault-production-ff266b50.up.railway.app/api';
async function apiRequest(endpoint, options = {}) {
  const method = options.method || 'GET';
  const headers = { ...options.headers };

  if (method !== 'GET') {
    const csrfResponse = await fetch(`${API}/auth/csrf`, {
      credentials: 'same-origin'
    });

    if (!csrfResponse.ok) {
      throw new Error('Could not obtain CSRF security token.');
    }

    const csrfData = await csrfResponse.json();
    headers['X-CSRF-TOKEN'] = csrfData.token;
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API}${endpoint}`, {
  ...options,
        method,
        headers,
        credentials: 'same-origin'
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Server returned an unexpected response.');
  }

  if (!response.ok) {
    throw new Error(
        data.error || data.message ||`Request failed: ${response.status}`
  );
  }

  return data;
}

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState('');
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [sharedDocuments, setSharedDocuments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeShares, setActiveShares] = useState({});

  const [selectedSection, setSelectedSection] = useState('documents');
  const [selectedDocument, setSelectedDocument] = useState(null);

  const [recipientEmail, setRecipientEmail] = useState('');
  const [permission, setPermission] = useState('VIEW');
  const [uploadFile, setUploadFile] = useState(null);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);

  // Notification states
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const knownDocumentIds = useRef(null);
  const notificationButtonRef = useRef(null);

  function showMessage(text, type = 'success') {
    setMessage(text);
    setMessageType(type);
  }

  // Sound alert when a new document is shared
  function playNotificationSound() {
    if (!soundEnabled) return;

    try {
      const AudioContext =
          window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) return;

      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.frequency.value = 880;
      oscillator.type = 'sine';

      gain.gain.setValueAtTime(0.15, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(
          0.001,
          audio.currentTime + 0.5
      );

      oscillator.start();
      oscillator.stop(audio.currentTime + 0.5);

      oscillator.onended = () => audio.close();
    } catch (error) {
      console.error('Sound notification unavailable:', error);
    }
  }

  async function handleVerifyAudit() {
    try {
      setLoading(true);

      const result = await apiRequest('/audit/verify');

      if (result.integrityValid) {
        showMessage(result.message, 'success');
      } else {
        showMessage(result.message, 'error');
      }
    } catch (error) {
      showMessage('Could not verify audit integrity.', 'error');
    } finally {
      setLoading(false);
    }
  }


  // Load all dashboard information
  async function loadDashboard() {
    const [docResult, sharedResult, auditResult] =
        await Promise.allSettled([
          apiRequest('/documents/my'),
          apiRequest('/documents/shared-with-me'),
          apiRequest('/audit/my')
        ]);

    if (docResult.status === 'fulfilled') {
      const docs = docResult.value;
      setDocuments(docs);

      const shares = {};

      await Promise.all(
          docs.map(async (doc) => {
            try {
              shares[doc.id] = await apiRequest(
                  `/documents/${doc.id}/shares`
            );
            } catch {
              shares[doc.id] = [];
            }
          })
      );

      setActiveShares(shares);
    } else {
      showMessage('Could not load your documents.', 'error');
    }

    if (sharedResult.status === 'fulfilled') {
      console.log(
          "SHARED DOCUMENT DETAILS:",
          JSON.stringify(sharedResult.value, null, 2)
      )
      setSharedDocuments(sharedResult.value);
    }
    if (auditResult.status === 'fulfilled') {
      console.log("AUDIT RESULT:", auditResult.value);
      console.log("AUDIT IS ARRAY:", Array.isArray(auditResult.value));
      setAuditLogs(auditResult.value);
    } else {
      console.error("AUDIT LOAD FAILED:", auditResult.reason);
    }
  }

  // Check login session
  useEffect(() => {
    async function checkSession() {
      try {
        const data = await apiRequest('/users/me');

        setUser(data.email);
        setProfile(data);
        setAuthenticated(true);
        await loadDashboard();
      } catch {
        setAuthenticated(false);
      }
    }

    checkSession();
  }, []);

  // Check for newly shared documents every 15 seconds
  useEffect(() => {
    if (!authenticated) return;

    let isFirstCheck = true;

    async function checkNewDocuments() {
      try {
        const docs = await apiRequest('/documents/shared-with-me');

        const currentIds = docs.map(
            doc => doc.documentId
        );

        if (isFirstCheck || knownDocumentIds.current === null) {
          knownDocumentIds.current = currentIds;
          isFirstCheck = false;
          return;
        }

        const newDocuments = docs.filter(
            doc => !knownDocumentIds.current.includes(doc.documentId)
        );

        if (newDocuments.length > 0) {
          const newNotifications = newDocuments.map(doc => ({
            id: `${doc.documentId}-${Date.now()}`,
          title: 'New document received',
              description: `${doc.filename} has been shared with you.`,
              time: new Date().toLocaleTimeString(),
              read: false
        }));

          setNotifications(previous => [
            ...newNotifications,
            ...previous
          ]);

          playNotificationSound();
          setSharedDocuments(docs);
        }

        knownDocumentIds.current = currentIds;
      } catch (error) {
        console.error('Notification check failed:', error);
      }
    }

    const interval = setInterval(checkNewDocuments, 15000);

    return () => clearInterval(interval);
  }, [authenticated, soundEnabled]);

  // Login and registration
  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const endpoint = isLogin
          ? '/auth/login'
          : '/auth/register';

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password
        })
      });

      showMessage(
          data.message || 'Access revoked successfully!',
          'success'
      );

      if (isLogin) {
        setUser(email.trim().toLowerCase());
        const profileData = await apiRequest('/users/me');
        setProfile(profileData);
        setAuthenticated(true);
        setPassword('');
        setSelectedSection('documents');
        knownDocumentIds.current = null;

        await loadDashboard();
      } else {
        setIsLogin(true);
        setPassword('');
      }
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Upload document
  async function handleUpload(e) {
    e.preventDefault();

    if (!uploadFile) {
      showMessage('Please select a file.', 'error');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const data = await apiRequest('/documents/upload', {
        method: 'POST',
        body: formData
      });

      showMessage(data.message);
      setUploadFile(null);
      e.target.reset();

      await loadDashboard();
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Share document
  async function handleShare(e) {
    e.preventDefault();

    if (!selectedDocument) return;

    setLoading(true);

    try {
      const data = await apiRequest(
          `/documents/${selectedDocument.id}/share`,
      {
        method: 'POST',
            body: JSON.stringify({
        recipientEmail: recipientEmail.trim().toLowerCase(),
        permission
      })
      }
    );

      showMessage(data.message);
      setRecipientEmail('');
      setSelectedDocument(null);
      setSelectedSection('documents');

      await loadDashboard();
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Revoke document access
  async function handleRevoke(documentId, shareId) {
    if (!window.confirm('Are you sure you want to revoke access?')) {
      return;
    }

    console.log("REVOKE IDs:", documentId, shareId);

    if (!documentId || !shareId) {
      showMessage("Document ID or Share ID is missing.", "error");
      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest(
          `/documents/${documentId}/revoke/${shareId}`,
      { method: 'POST' }
    );

      showMessage(
          data.message || "Access revoked successfully!",
          "success"
      );

      await loadDashboard();

    } catch (error) {
      console.error("REVOKE ERROR:", error);
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  // Verify audit integrity
  async function verifyAudit() {
    setLoading(true);

    try {
      const data = await apiRequest('/audit/verify');

      showMessage(
          data.message,
          data.integrityValid ? 'success' : 'error'
      );
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Logout
  async function handleLogout() {
    setLoading(true);

    try {
      await apiRequest('/auth/logout', {
        method: 'POST'
      });

      setAuthenticated(false);
      setUser('');
      setDocuments([]);
      setSharedDocuments([]);
      setAuditLogs([]);
      setActiveShares({});
      setNotifications([]);
      knownDocumentIds.current = null;

      setSelectedSection('documents');
      showMessage('Logged out successfully.');
    } catch (error) {
      showMessage(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  // Mark notifications as read
  function markNotificationsRead() {
    setNotifications(previous =>
        previous.map(item => ({
          ...item,
          read: true
        }))
    );
  }

  const unreadCount = notifications.filter(
      item => !item.read
  ).length;

  // Login and registration screen
  if (!authenticated) {
    return (
        <div className="auth-card">

          <div className="auth-brand">
            <div className="brand-icon">🔐</div>
            <span>Trust<span>Vault</span></span>
          </div>

          <div className="auth-illustration">🛡️</div>

          <h1 className="auth-heading">
            {isLogin ? 'Welcome Back!' : 'Create Account'}
          </h1>

          <p className="auth-subtitle">
            {isLogin
                ? 'Access your secure document workspace.'
                : 'Create your account and protect your documents.'}
          </p>

          <form onSubmit={handleSubmit} autoComplete="off">

            <div className="auth-field">
              <label>Email Address</label>
              <input
                  type="email"
                  name="trustvault_email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="off"
                  readOnly
                  onFocus={e => e.target.removeAttribute('readonly')}
                  required
              />
            </div>

            <div className="auth-field">
              <label>Password</label>

              <div className="password-input-wrapper">
                <input
                    type={showPassword ? "text" : "password"}
                    name="trustvault_password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="new-password"
                    readOnly
                    onFocus={e => e.target.removeAttribute('readonly')}
                    minLength={8}
                    maxLength={72}
                    required
                />

                <span
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    role="button"
                    tabIndex={0}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setShowPassword(!showPassword);
                      }
                    }}
                >
    {showPassword ? (
        <svg viewBox="0 0 24 24" width="20" height="20"
             fill="none" stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 5 9 7" />
          <path d="M6.2 6.2C3.6 7.8 2 10.5 2 12c0 2 4 7 10 7" />
        </svg>
    ) : (
        <svg viewBox="0 0 24 24" width="20" height="20"
             fill="none" stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
    )}
</span>
              </div>
            </div>

            <button
                className="primary-button full-button auth-submit"
                type="submit"
                disabled={loading}
            >
              {loading
                  ? 'Please wait...'
                  : isLogin
                      ? 'Login to TrustVault →'
                      : 'Create Secure Account →'}
            </button>

          </form>

          {message && (
              <p className={messageType === 'error' ? 'error' : 'success'}>
                {message}
              </p>
          )}

          <div className="switch-text">
  <span>
    {isLogin ? "Don't have an account?" : 'Already registered?'}
  </span>


            <div className="auth-switch-buttons">
              <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setMessage('');
                    setPassword('');
                  }}
              >
                {isLogin ? 'Register' : 'Login'}
              </button>
            </div>
          </div>
          <div className="auth-security">
            🛡️ Your documents. Your privacy. Your control.
          </div>

        </div>
    );
  }



  return (
      <div className="app-shell">
        <aside
            className="sidebar"
            tabIndex={0}
            aria-label="Dashboard navigation"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.currentTarget.scrollBy({ top: 60, behavior: 'smooth' });
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                e.currentTarget.scrollBy({ top: -60, behavior: 'smooth' });
              } else if (e.key === 'PageDown') {
                e.preventDefault();
                e.currentTarget.scrollBy({ top: 300, behavior: 'smooth' });
              } else if (e.key === 'PageUp') {
                e.preventDefault();
                e.currentTarget.scrollBy({ top: -300, behavior: 'smooth' });
              }
            }}
        >
          <div className="sidebar-brand">
            <div className="brand-icon">🛡️</div>
            <span>TrustVault</span>
          </div>

          <p className="sidebar-label">WORKSPACE</p>

          <nav className="sidebar-nav">
            <button
                className={`nav-item ${selectedSection === 'documents' ? 'active' : ''}`}
                onClick={() => setSelectedSection('documents')}
            >
              <span className="nav-icon">📁</span>
              My Documents
            </button>

            <button
                className={`nav-item ${selectedSection === 'upload' ? 'active' : ''}`}
                onClick={() => setSelectedSection('upload')}
            >
              <span className="nav-icon">⬆️</span>
              Upload
            </button>

            <button
                className={`nav-item ${selectedSection === 'shared' ? 'active' : ''}`}
                onClick={() => setSelectedSection('shared')}
            >
              <span className="nav-icon">🤝</span>
              Shared With Me
              {sharedDocuments.length > 0 && (
                  <span className="nav-count">{sharedDocuments.length}</span>
              )}
            </button>

            <button
                className={`nav-item ${selectedSection === 'audit' ? 'active' : ''}`}
                onClick={() => setSelectedSection('audit')}
            >
              <span className="nav-icon">📋</span>
              Audit Logs
            </button>
            <button
            className={`nav-item ${selectedSection === 'profile' ? 'active' : ''}`}
            onClick={() => setSelectedSection('profile')}
            >
            <span className="nav-icon">👤</span>
            My Profile
          </button>
          </nav>

          <div className="sidebar-security">
            <div className="security-shield">🔒</div>
            <div>
              <strong>Security Active</strong>
              <p>Your files are protected</p>
            </div>
          </div>

        </aside>

        <main className="main-area">
          <header className="topbar">
            <div className="breadcrumb">
              <span>TrustVault</span>
              <span>/</span>
              <strong>
                {selectedSection === 'documents'&& 'My Documents' }
                {selectedSection === 'upload' && 'Upload Document'}
                {selectedSection === 'shared' && 'Shared With Me'}
                {selectedSection === 'share' && 'Share Document'}
                {selectedSection === 'audit' && 'Audit Logs'}
                {selectedSection === 'profile' && 'My Profile'}
              </strong>
            </div>

            <div className="topbar-actions">
              <div className="topbar-account">
                <div className="topbar-user">
                  <span className="user-avatar">👤</span>
                  <div className="user-info">
                    <strong>My Account</strong>
                    <span>{profile?.email || user || 'User'}</span>
                  </div>
                </div>

                <button className="logout-button" onClick={handleLogout}>
                  <span>↪️</span> Logout
                </button>
              </div>
            </div>
          </header>

          <div className="dashboard-content">
            {message && (
                <div className="message-banner">
                  {message}
                </div>
            )}

            {selectedSection === 'documents' && (
                <>
                  <section className="welcome-banner">
                    <div>
                      <p className="eyebrow">YOUR SECURE WORKSPACE</p>
                      <h1>Welcome to TrustVault 👋</h1>
                      <p>
                        Store, manage and securely share your documents.
                      </p>
                    </div>
                    <div className="welcome-art">🛡️</div>
                  </section>

                  <section className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon">📁</div>
                      <h2>{documents.length}</h2>
                      <p>My Documents</p>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon">🤝</div>
                      <h2>{sharedDocuments.length}</h2>
                      <p>Shared With Me</p>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon">🔗</div>
                      <h2>
                        {Object.values(activeShares).reduce(
                            (total, shares) => total + shares.length,
                            0
                        )}
                      </h2>
                      <p>Active Shares</p>
                    </div>
                  </section>

                  <div className="section-heading">
                    <div>
                      <h2>My Documents</h2>
                      <p>Manage your uploaded files and sharing permissions.</p>
                    </div>
                    <button
                        className="action-button"
                        onClick={() => setSelectedSection('upload')}
                    >
                      + Upload Document
                    </button>
                  </div>

                  {documents.length === 0 ? (
                      <div className="empty-state">
                        <div className="large-panel-icon">📂</div>
                        <h3>No documents uploaded yet</h3>
                        <p>Upload your first document to get started.</p>
                      </div>
                  ) : (
                      <div className="document-grid">
                        {documents.map((doc) => (
                            <div className="document-card" key={doc.id}>
                              <div className="file-card-top">
                                <div className="file-icon">📄</div>
                                <span className="private-tag">PRIVATE</span>
                              </div>

                              <h3>{doc.originalFilename || doc.fileName}</h3>
                              <p className="file-id">Document ID: {doc.id}</p>

                              <div className="file-details">
                                <span>{doc.contentType || 'Document'}</span>
                                <span className="file-date">
                          {doc.createdAt
                              ? new Date(doc.createdAt).toLocaleDateString()
                              : ''}
                        </span>
                              </div>

                              <div className="file-actions">
                                <button
                                    className="action-button"
                                    onClick={() =>
                                        window.open(
                                            `${API}/documents/${doc.id}/view`,
                                      '_blank'
                                      )
                                    }
                                >
                                  View
                                </button>

                                <button
                                    className="action-button"
                                    onClick={() =>
                                        window.open(
                                            `${API}/documents/${doc.id}/download`,
                                      '_blank'
                                      )
                                    }
                                >
                                  Download
                                </button>

                                <button
                                    className="action-button"
                                    onClick={() => {
                                      setSelectedDocument(doc);
                                      setSelectedSection('share');
                                    }}
                                >
                                  Share
                                </button>
                              </div>

                              {activeShares[doc.id]?.length > 0 && (
                                  <div className="shares-area">
                                    <h4>Active Shares</h4>

                                    {activeShares[doc.id].map((share) => (
                                        <div className="share-row" key={share.shareId}>
                                          <div>
                                            <span>{share.recipientEmail}</span>

                                            <span className="permission-tag">
                        {share.permission}
                    </span>
                                          </div>

                                          <button
                                              className="revoke-button"
                                              onClick={() =>
                                                  handleRevoke(doc.id, share.shareId)
                                              }
                                          >
                                            Revoke
                                          </button>
                                        </div>
                                    ))}
                                  </div>
                              )}
                            </div>
                        ))}
                      </div>
                  )}
                </>
            )}

            {selectedSection === 'upload' && (
                <section className="content-panel">
                  <div className="panel-heading">
                    <div className="large-panel-icon">⬆️</div>
                    <div>
                      <h2>Upload a Document</h2>
                      <p>Your uploaded documents are private by default.</p>
                    </div>
                  </div>

                  <form onSubmit={handleUpload}>
                    <label className="upload-dropzone">
                      <div className="upload-symbol">📁</div>
                      <h3>Select a document</h3>
                      <p>Choose a file from your device.</p>
                      <input
                          type="file"
                          onChange={(event) =>
                              setUploadFile(event.target.files?.[0] || null)
                          }
                          required
                      />
                    </label>

                    {uploadFile && (
                        <p className="selected-file">
                          Selected: {uploadFile.name}
                        </p>
                    )}

                    <div className="privacy-notice">
                      🔒 This document will remain private until you share it.
                    </div>

                    <button
                        className="action-button"
                        type="submit"
                        disabled={loading || !uploadFile}
                    >
                      {loading ? 'Uploading...' : 'Upload Securely'}
                    </button>
                  </form>
                </section>
            )}


            {selectedSection === 'profile' && (
                <section className="content-panel profile-panel">
                  <div className="profile-header">
                    <div className="profile-avatar-large">
                      {(typeof user === 'string' ? user : user?.email || 'U')
                          .charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <h2>My Profile</h2>
                      <p>Manage your TrustVault account information.</p>
                    </div>
                  </div>

                  <div className="profile-details">

                    <div className="profile-detail-card">
                      <span className="profile-detail-icon">👤</span>
                      <div>
                        <label>Account Email</label>
                        <h3>{profile?.email || user || 'Not available'}</h3>
                      </div>
                    </div>

                    <div className="profile-detail-card">
                      <span className="profile-detail-icon">🛡️</span>
                      <div>
                        <label>Account Role</label>
                        <h3>{profile?.role || 'USER'}</h3>
                      </div>
                    </div>

                    <div className="profile-detail-card">
                      <span className="profile-detail-icon">📅</span>
                      <div>
                        <label>Member Since</label>
                        <h3>
                          {profile?.createdAt
                              ? new Date(profile.createdAt).toLocaleDateString()
                              : 'Not available'}
                        </h3>
                      </div>
                    </div>

                    <div className="profile-detail-card">
                      <span className="profile-detail-icon">📁</span>
                      <div>
                        <label>My Documents</label>
                        <h3>{documents.length} Documents</h3>
                      </div>
                    </div>

                  </div>

                  <div className="profile-security-note">
                    🔐 Your account and documents are protected by TrustVault security.
                  </div>
                </section>
            )}

            {selectedSection === 'share' && (
                <section className="content-panel">
                  <div className="panel-heading">
                    <div className="large-panel-icon">🤝</div>
                    <div>
                      <h2>Share Document</h2>
                      <p>
                        Choose who can access your document and what they can do.
                      </p>
                    </div>
                  </div>

                  {selectedDocument && (
                      <p className="selected-file">
                        Document: {selectedDocument.originalFilename ||
                          selectedDocument.fileName}
                      </p>
                  )}

                  <form onSubmit={handleShare} className="share-form">
                    <label>
                      Recipient Email
                      <input
                          type="email"
                          value={recipientEmail}
                          onChange={(event) =>
                              setRecipientEmail(event.target.value)
                          }
                          placeholder="Enter recipient email"
                          required
                      />
                    </label>

                    <label>
                      Permission
                      <select
                          value={permission}
                          onChange={(event) => setPermission(event.target.value)}
                      >
                        <option value="VIEW">View Only</option>
                        <option value="DOWNLOAD">Download</option>
                      </select>
                    </label>

                    <button
                        className="action-button"
                        type="submit"
                        disabled={loading || !selectedDocument}
                    >
                      {loading ? 'Sharing...' : 'Share Document'}
                    </button>

                    <button
                        type="button"
                        className="cancel-button"
                        onClick={() => {
                          setSelectedDocument(null);
                          setRecipientEmail('');
                          setSelectedSection('documents');
                        }}
                    >
                      Cancel
                    </button>
                  </form>
                </section>
            )}

            {selectedSection === 'shared' && (
                <>
                  <div className="section-heading">
                    <div>
                      <h2>Shared With Me</h2>
                      <p>Documents other users have shared with you.</p>
                    </div>
                  </div>

                  {sharedDocuments.length === 0 ? (
                      <div className="empty-state">
                        <div className="large-panel-icon">🤝</div>
                        <h3>No shared documents</h3>
                        <p>Documents shared with your account will appear here.</p>
                      </div>
                  ) : (
                      <div className="document-grid">
                        {sharedDocuments.map((doc) => (
                            <div className="document-card" key={doc.documentId}>
                              <div className="file-card-top">
                                <div className="file-icon">📄</div>
                                <span className="shared-tag">SHARED</span>
                              </div>

                              <h3>{doc.filename}</h3>
                              <p className="shared-owner">
                                <strong>Shared by:</strong> {doc.ownerEmail}
                              </p>
                              <div className="document-info">
                                <p className="file-id">
                                  <strong>Document ID:</strong>
                                  <span>#{doc.documentId}</span>
                                </p>

                                <div className="file-details">
                                  <strong>Permission:</strong>
                                  <span className={`permission-badge ${doc.permission.toLowerCase()}`}>
            {doc.permission}
        </span>
                                </div>
                              </div>
                              <div className="file-actions">
                                <button
                                    className="action-button"
                                    onClick={() =>
                                        window.open(
                                            `${API}/documents/${doc.documentId}/view`,
                                      '_blank'
                                      )
                                    }
                                >
                                  View
                                </button>

                                {doc.permission === 'DOWNLOAD' && (
                                    <button
                                        className="action-button"
                                        onClick={() =>
                                            window.open(
                                                `${API}/documents/${doc.documentId}/download`,
                                          '_blank'
                                          )
                                        }
                                    >
                                      Download
                                    </button>
                                )}
                              </div>
                            </div>
                        ))}
                      </div>
                  )}
                </>
            )}

            {selectedSection === 'audit' && (
                <section className="content-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Audit Logs</h2>
                      <p>Review recorded security activities.</p>
                    </div>
                    <button
                        className="action-button"
                        onClick={handleVerifyAudit}
                        disabled={loading}
                    >
                      {loading ? 'Verifying...' : 'Verify Audit Integrity'}
                    </button>
                  </div>

                  {auditLogs.length === 0 ? (
                      <div className="empty-state">
                        <div className="large-panel-icon">📋</div>
                        <h3>No audit records</h3>
                        <p>Your security activities will appear here.</p>
                      </div>
                  ) : (
                      <div className="audit-list">
                        {auditLogs.map((log) => (
                            <div className="audit-card" key={log.id}>
                              <div className="audit-icon">🔐</div>
                              <div className="audit-info">
                                <strong>{log.action}</strong>
                                <p>{log.actorEmail || log.actor_email}</p>
{/*                                <span className="audit-time">*/}
{/*  {log.timestamp*/}
{/*      ? new Date(log.timestamp).toLocaleString()*/}
{/*      : ''}*/}
{/*</span>*/}


                                <div className="audit-datetime">
                                  {log.timestamp && (
                                      <>
      <span className="audit-date">
        📅 {new Date(log.timestamp).toLocaleDateString()}
      </span>
                                        <span className="audit-clock">
        🕒 {new Date(log.timestamp).toLocaleTimeString()}
      </span>
                                      </>
                                  )}
                                </div>
                                {log.documentId != null && log.documentId !== 0 && (
                                    <p className="audit-document">
                                      Document ID: #{log.documentId}
                                    </p>
                                )}
                              </div>
                            </div>
                        ))}
                      </div>
                  )}
                </section>
            )}
            <footer className="dashboard-footer">
              <span>TrustVault © 2026</span>
              <span>🔒 Secure Document Management</span>
            </footer>
          </div>
        </main>
      </div>
  );
}

export default App;