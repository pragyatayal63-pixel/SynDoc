import { useEffect, useState } from "react";
import Block from "./Block";
import { fetchDocument } from "../api/documentsApi";
import { sampleBlocks } from "../data/sampleBlocks";
import "../editor.css";

export default function Editor({ document, onBack }) {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchDocument(document.id)
      .then((doc) => !cancelled && setBlocks(doc.blocks))
      .catch(() => {
        if (cancelled) return;
        setBlocks(sampleBlocks);
        setUsingSample(true);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [document.id]);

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
      {usingSample && (
        <p className="notice">Backend not connected. Showing sample blocks.</p>
      )}
      {loading ? (
        <p>Loading document...</p>
      ) : (
        blocks.map((block) => (
          <Block key={block.id} block={block} onChange={updateBlock} />
        ))
      )}
    </section>
  );
}
