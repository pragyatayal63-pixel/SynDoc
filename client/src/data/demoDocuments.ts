import type { DocumentOwner, SyncDocument } from '../types/document';
import { extractTextExcerpt } from '../utils/sanitize';

export const CURRENT_USER: DocumentOwner = {
  id: 'user-local-1',
  name: 'Alex Morgan',
  email: 'alex.morgan@syncdoc.io',
  avatarInitials: 'AM',
  color: '#2563eb',
};

const PEER_ELENA: DocumentOwner = {
  id: 'user-elena',
  name: 'Elena Rostova',
  email: 'elena.rostova@syncdoc.io',
  avatarInitials: 'ER',
  color: '#0d9488',
};

const PEER_MARCUS: DocumentOwner = {
  id: 'user-marcus',
  name: 'Marcus Chen',
  email: 'marcus.chen@syncdoc.io',
  avatarInitials: 'MC',
  color: '#7c3aed',
};

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

const rawDocs: Array<Omit<SyncDocument, 'excerpt'>> = [
  {
    id: 'doc-architecture-spec',
    title: 'SyncDoc CRDT & AST Conflict Resolution Spec',
    content:
      '<h1>SyncDoc CRDT &amp; AST Conflict Resolution</h1><p>This technical specification defines how concurrent edits are merged across distributed browser sessions using Yjs CRDT state vectors without overwriting local user input.</p><h2>Core Synchronization Principles</h2><ul><li><strong>Delta-based updates:</strong> Only incremental binary Yjs updates are transmitted over WebSocket.</li><li><strong>Local input preservation:</strong> Incoming remote transactions are merged into ProseMirror without resetting editor selection or state.</li></ul><blockquote>Collaboration must remain deterministic even under intermittent network conditions.</blockquote>',
    owner: CURRENT_USER,
    status: 'Synced',
    createdAt: daysAgo(6),
    updatedAt: hoursAgo(2),
    lastOpenedAt: hoursAgo(1),
    starred: true,
    sharedWithMe: false,
    trashed: false,
    collaboratorCount: 3,
  },
  {
    id: 'doc-q4-product-roadmap',
    title: 'Q4 Enterprise Collaboration Roadmap',
    content:
      '<h1>Q4 Product Roadmap</h1><p>Key milestones for the SyncDoc workspace rollout across engineering and product teams.</p><h2>Phase 1 Deliverables</h2><ol><li>Block-based rich text editor powered by Tiptap and ProseMirror.</li><li>Real-time WebSocket synchronization via y-websocket.</li><li>Presence indicators and offline-resilient editing.</li></ol>',
    owner: PEER_ELENA,
    status: 'Shared',
    createdAt: daysAgo(10),
    updatedAt: hoursAgo(5),
    lastOpenedAt: hoursAgo(4),
    starred: true,
    sharedWithMe: true,
    trashed: false,
    collaboratorCount: 4,
  },
  {
    id: 'doc-api-gateway-notes',
    title: 'WebSocket Relay & Presence Protocol Notes',
    content:
      '<h1>WebSocket Relay Protocol</h1><p>Notes on room-based awareness channels and connection lifecycle states (<code>connected</code>, <code>connecting</code>, <code>disconnected</code>).</p><pre><code>VITE_SYNC_WS_URL=ws://localhost:1234</code></pre><p>When the relay is unreachable, the client falls back cleanly to local editing mode.</p>',
    owner: PEER_MARCUS,
    status: 'In Review',
    createdAt: daysAgo(4),
    updatedAt: daysAgo(1),
    lastOpenedAt: hoursAgo(18),
    starred: false,
    sharedWithMe: true,
    trashed: false,
    collaboratorCount: 2,
  },
  {
    id: 'doc-onboarding-guide',
    title: 'Engineering Onboarding & Style Guide',
    content:
      '<h1>Engineering Onboarding</h1><p>Welcome to the SyncDoc frontend repository. Follow strict TypeScript conventions and keep editor state decoupled from React component re-renders.</p><ul><li>Use modular components under <code>src/components</code>.</li><li>Sanitize external HTML with DOMPurify.</li></ul>',
    owner: CURRENT_USER,
    status: 'Draft',
    createdAt: daysAgo(14),
    updatedAt: daysAgo(3),
    lastOpenedAt: daysAgo(2),
    starred: false,
    sharedWithMe: false,
    trashed: false,
    collaboratorCount: 1,
  },
];

export const INITIAL_DEMO_DOCUMENTS: SyncDocument[] = rawDocs.map((doc) => ({
  ...doc,
  excerpt: extractTextExcerpt(doc.content),
}));
