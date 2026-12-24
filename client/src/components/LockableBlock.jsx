import { useEffect, useRef } from "react";
import Block from "./Block";

// Wraps one block. If another user holds the lock, the block becomes read-only.
export default function LockableBlock({ block, owner, onChange, onEditing }) {
  const ref = useRef(null);
  const locked = Boolean(owner && !owner.isMe);

  // If the lock lands on a block I was typing in, take my cursor out of it
  useEffect(() => {
    const active = document.activeElement;
    if (locked && active && ref.current?.contains(active)) active.blur();
  }, [locked]);

  return (
    <div
      ref={ref}
      className={locked ? "block-wrap locked" : "block-wrap"}
      style={locked ? { "--editor-color": owner.color } : undefined}
      onFocus={() => onEditing(block.id)}
      onBlur={() => onEditing(null)}
    >
      {locked && (
        <div className="badges">
          <span className="badge" style={{ background: owner.color }}>
            Locked: {owner.name} is editing
          </span>
        </div>
      )}
      <Block block={block} locked={locked} onChange={onChange} />
    </div>
  );
}
