import { useCallback, useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { applyTextDiff } from "../sync/textDiff";
import { localUser } from "../sync/identity";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:1234";

// One block becomes one Y.Map. Its text is a Y.Text so edits merge character by character.
function toYMap(block) {
  const map = new Y.Map();
  for (const [key, value] of Object.entries(block)) {
    map.set(key, key === "text" ? new Y.Text(value) : value);
  }
  return map;
}

export function useSyncedBlocks(docId, initialBlocks) {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [status, setStatus] = useState("connecting");
  const [users, setUsers] = useState([]);
  const ydocRef = useRef(null);
  const providerRef = useRef(null);

  useEffect(() => {
    const ydoc = new Y.Doc();
    const yblocks = ydoc.getArray("blocks");
    const meta = ydoc.getMap("meta");
    const provider = new WebsocketProvider(WS_URL, `syncdoc-${docId}`, ydoc);
    const awareness = provider.awareness;
    ydocRef.current = ydoc;
    providerRef.current = provider;

    const refresh = () =>
      setBlocks(yblocks.toArray().map((block) => block.toJSON()));
    yblocks.observeDeep(refresh);

    // Presence: who is here, and which block each person is editing
    awareness.setLocalStateField("user", localUser);
    awareness.setLocalStateField("editing", null);
    awareness.setLocalStateField("editingAt", null);
    const refreshUsers = () => {
      const list = [];
      awareness.getStates().forEach((state, clientId) => {
        if (!state.user) return;
        list.push({
          clientId,
          ...state.user,
          editing: state.editing ?? null,
          editingAt: state.editingAt ?? null,
          isMe: clientId === awareness.clientID,
        });
      });
      setUsers(list);
    };
    awareness.on("change", refreshUsers);
    refreshUsers();

    // Fill an empty shared document with the blocks loaded from the API (or sample data)
    function seedIfEmpty() {
      if (meta.get("seeded") || yblocks.length > 0) return;
      ydoc.transact(() => {
        yblocks.push(initialBlocks.map(toYMap));
        meta.set("seeded", true);
      });
    }

    provider.on("sync", (isSynced) => isSynced && seedIfEmpty());
    provider.on("status", (event) => setStatus(event.status));
    const timer = setTimeout(seedIfEmpty, 1000);

    return () => {
      clearTimeout(timer);
      yblocks.unobserveDeep(refresh);
      awareness.off("change", refreshUsers);
      provider.destroy();
      ydoc.destroy();
      ydocRef.current = null;
      providerRef.current = null;
    };
  }, [docId]);

  // Write a local change into the shared document
  const updateBlock = useCallback((id, changes) => {
    const ydoc = ydocRef.current;
    if (!ydoc) return;
    const target = ydoc
      .getArray("blocks")
      .toArray()
      .find((block) => block.get("id") === id);
    if (!target) return;

    ydoc.transact(() => {
      for (const [key, value] of Object.entries(changes)) {
        const current = target.get(key);
        if (current instanceof Y.Text) applyTextDiff(current, value);
        else target.set(key, value);
      }
    });
  }, []);

  // Tell other users which block this user is editing (null = none) and since when
  const setEditingBlock = useCallback((blockId) => {
    const awareness = providerRef.current?.awareness;
    if (!awareness) return;
    awareness.setLocalState({
      ...awareness.getLocalState(),
      editing: blockId,
      editingAt: blockId ? Date.now() : null,
    });
  }, []);

  return { blocks, status, users, updateBlock, setEditingBlock };
}
