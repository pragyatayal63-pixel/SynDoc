import { useState } from "react";
import Block from "./Block";
import { sampleBlocks } from "../data/sampleBlocks";
import "../editor.css";

export default function Editor({ document, onBack }) {
  const [blocks, setBlocks] = useState(sampleBlocks);

  // Merge a change (for example { text } or { items }) into one block
  function updateBlock(id, changes) {
    setBlocks((current) =>
      current.map((b) => (b.id === id ? { ...b, ...changes } : b))
    );
  }

  return (
    <section>
      <button className="back" onClick={onBack}>← Back to documents</button>
      <h1>{document.title}</h1>
      {blocks.map((block) => (
        <Block key={block.id} block={block} onChange={updateBlock} />
      ))}
    </section>
  );
}
