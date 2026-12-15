import React from 'react';

export default function Sidebar({ docs, activeDocId, onSelectDoc, onNewDoc }) {
  return (
    <aside className="sidebar">
      <button className="new-doc-btn" onClick={onNewDoc}>
        + New Document
      </button>

      <div className="doc-list-label">DOCUMENTS</div>
      <ul className="doc-list">
        {docs.map((doc) => (
          <li
            key={doc.id}
            className={`doc-item ${doc.id === activeDocId ? 'active' : ''}`}
            onClick={() => onSelectDoc(doc.id)}
          >
            {doc.title}
          </li>
        ))}
      </ul>
    </aside>
  );
}