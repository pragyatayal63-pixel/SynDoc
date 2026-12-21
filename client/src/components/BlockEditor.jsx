import Block from "./Block";
import { useSyncedBlocks } from "../hooks/useSyncedBlocks";
import "../sync.css";

export default function BlockEditor({ docId, initialBlocks }) {
  const { blocks, status, updateBlock } = useSyncedBlocks(docId, initialBlocks);

  return (
    <>
      <p className="sync-status" data-status={status}>
        {status === "connected"
          ? "Live: synced with the server"
          : "Local only: sync server not connected"}
      </p>
      {blocks.map((block) => (
        <Block key={block.id} block={block} onChange={updateBlock} />
      ))}
    </>
  );
}
