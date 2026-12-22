import Block from "./Block";
import PresenceBar from "./PresenceBar";
import { useSyncedBlocks } from "../hooks/useSyncedBlocks";
import "../sync.css";
import "../presence.css";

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
      {blocks.map((block) => {
        const editors = users.filter(
          (user) => !user.isMe && user.editing === block.id
        );
        return (
          <div
            key={block.id}
            className={editors.length ? "block-wrap remote-editing" : "block-wrap"}
            style={editors.length ? { "--editor-color": editors[0].color } : undefined}
            onFocus={() => setEditingBlock(block.id)}
            onBlur={() => setEditingBlock(null)}
          >
            {editors.length > 0 && (
              <div className="badges">
                {editors.map((user) => (
                  <span
                    key={user.clientId}
                    className="badge"
                    style={{ background: user.color }}
                  >
                    {user.name} is editing
                  </span>
                ))}
              </div>
            )}
            <Block block={block} onChange={updateBlock} />
          </div>
        );
      })}
    </>
  );
}
