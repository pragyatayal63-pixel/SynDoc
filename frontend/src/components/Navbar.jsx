import React from 'react';

export default function Navbar({ docTitle, setDocTitle, syncStatus }) {
  return (
    <header className="navbar">
      <div className="navbar-left">
        <span className="brand-logo">SyncDoc</span>
        <input
          type="text"
          className="doc-title-input"
          value={docTitle}
          onChange={(e) => setDocTitle(e.target.value)}
          placeholder="Untitled Document"
        />
      </div>

      <div className="navbar-right">
        <span className={`sync-badge ${syncStatus === 'Synced' ? 'synced' : 'syncing'}`}>
          ● {syncStatus}
        </span>
        <div className="collaborators">
          <span className="avatar" title="Priyanka (You)">P</span>
          <span className="avatar avatar-alt" title="Teammate">T</span>
        </div>
      </div>
    </header>
  );
}