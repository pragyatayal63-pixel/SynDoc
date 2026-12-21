import { useEffect, useState } from "react";
import BlockEditor from "./BlockEditor";
import { fetchDocument } from "../api/documentsApi";
import { sampleBlocks } from "../data/sampleBlocks";
import "../editor.css";

export default function Editor({ document, onBack }) {
  const [initialBlocks, setInitialBlocks] = useState(null);
  const [usingSample, setUsingSample] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchDocument(document.id)
      .then((doc) => !cancelled && setInitialBlocks(doc.blocks))
      .catch(() => {
        if (cancelled) return;
        setInitialBlocks(sampleBlocks);
        setUsingSample(true);
      });
    return () => {
      cancelled = true;
    };
  }, [document.id]);

  return (
    <section>
      <button className="back" onClick={onBack}>← Back to documents</button>
      <h1>{document.title}</h1>
      {usingSample && (
        <p className="notice">Backend not connected. Showing sample blocks.</p>
      )}
      {initialBlocks === null ? (
        <p>Loading document...</p>
      ) : (
        <BlockEditor docId={document.id} initialBlocks={initialBlocks} />
      )}
    </section>
  );
}
