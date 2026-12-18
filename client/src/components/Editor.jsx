import { useState } from "react";
import Block from "./Block";
import { sampleBlocks } from "../data/sampleBlocks";
import "../editor.css";

export default function Editor({ document, onBack }) {
  const [blocks, setBlocks] = useState(sampleBlocks);

  function updateBlockText(id, text) {
    setBlocks((current) =>
      current.map((b) => (b.id === id ? { ...b, text } : b))
    );
  }

  return (
    <section>
      <button className="back" onClick={onBack}>← Back to documents</button>
      <h1>{document.title}</h1>
      {blocks.map((block) => (
        <Block key={block.id} block={block} onChange={updateBlockText} />
      ))}
    </section>
  );
}
