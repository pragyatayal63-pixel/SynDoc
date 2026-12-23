import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import type { CollaboratorPresence } from '../types/collaboration';

const DEFAULT_WS_URL = 'ws://localhost:1234';
const SESSION_USER_KEY = 'syncdoc_session_user_v1';

const COLLABORATOR_COLORS = [
  '#2563eb',
  '#0d9488',
  '#7c3aed',
  '#d97706',
  '#db2777',
  '#059669',
];

export interface LocalSessionUser {
  id: string;
  name: string;
  role: string;
  color: string;
  initials: string;
}

export interface CollaborationResources {
  ydoc: Y.Doc;
  provider: WebsocketProvider;
  wsUrl: string;
  roomId: string;
}

export function getSyncWsUrl(): string {
  const configured = import.meta.env.VITE_SYNC_WS_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  return DEFAULT_WS_URL;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getSessionUser(): LocalSessionUser {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalSessionUser;
    }
  } catch {
    // Fallback if sessionStorage is unavailable.
  }

  const randomIndex = Math.floor(Math.random() * COLLABORATOR_COLORS.length);
  const user: LocalSessionUser = {
    id: `session-${Math.random().toString(36).slice(2, 8)}`,
    name: 'Alex Morgan',
    role: 'Editor',
    color: COLLABORATOR_COLORS[randomIndex],
    initials: 'AM',
  };

  try {
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage errors.
  }

  return user;
}

export function updateSessionUserName(name: string): LocalSessionUser {
  const current = getSessionUser();
  const trimmed = name.trim() || 'Alex Morgan';
  const updated: LocalSessionUser = {
    ...current,
    name: trimmed,
    initials: computeInitials(trimmed),
  };

  try {
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors.
  }

  return updated;
}

export function createCollaborationResources(
  documentId: string,
): CollaborationResources {
  const wsUrl = getSyncWsUrl();
  const roomId = `syncdoc-${documentId}`;
  const ydoc = new Y.Doc();

  const provider = new WebsocketProvider(wsUrl, roomId, ydoc, {
    connect: true,
    maxBackoffTime: 5000,
  });

  const user = getSessionUser();
  provider.awareness.setLocalStateField('user', {
    id: user.id,
    name: user.name,
    role: user.role,
    color: user.color,
    initials: user.initials,
  });

  return {
    ydoc,
    provider,
    wsUrl,
    roomId,
  };
}

export function getSimulatedDemoCollaborators(): CollaboratorPresence[] {
  const nowIso = new Date().toISOString();
  return [
    {
      clientId: -1,
      id: 'demo-elena',
      name: 'Elena Rostova',
      role: 'Staff Architect',
      color: '#0d9488',
      initials: 'ER',
      online: false,
      isSimulated: true,
      lastSeenAt: nowIso,
    },
    {
      clientId: -2,
      id: 'demo-marcus',
      name: 'Marcus Chen',
      role: 'Product Lead',
      color: '#7c3aed',
      initials: 'MC',
      online: false,
      isSimulated: true,
      lastSeenAt: nowIso,
    },
  ];
}
