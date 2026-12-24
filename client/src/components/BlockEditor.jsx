import LockableBlock from "./LockableBlock";
import PresenceBar from "./PresenceBar";
import { useSyncedBlocks } from "../hooks/useSyncedBlocks";
import "../sync.css";
import "../presence.css";

// The user who started editing a block first holds its lock.
// If two users start at the same moment, the lower client id wins.
function getLockOwner(blockId, users) {
  const editors = users.filter((user) => user.editing === blockId);
  if (editors.length === 0) return null;
  return editors.reduce((first, next) => {
    const a = first.editingAt ?? 0;
    const b = next.editingAt ?? 0;
    if (b < a) return next;
    if (b === a && next.clientId < first.clientId) return next;
    return first;
  });
}

export default function BlockEditor({ docId, initialBlocks }) {
  const { blocks, status, users, updateBlock, setEditingBlock } =
    useSyncedBlocks(docId, initialBlocks);

  return (
    <>
      <p className="sync-status" data-status={status}>
        {status === "connected"
          ? "Live: synced with the server"
          : "Local only: sync server not connected"}
      </p>
      <PresenceBar users={users} />
      {blocks.map((block) => (
        <LockableBlock
          key={block.id}
          block={block}
          owner={getLockOwner(block.id, users)}
          onChange={updateBlock}
          onEditing={setEditingBlock}
        />
      ))}
    </>
  );
}
