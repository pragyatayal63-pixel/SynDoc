// Temporary block data. Agree on this format with the backend and sync teammates.
export const sampleBlocks = [
  { id: "b1", type: "heading", level: 1, text: "API design spec" },
  { id: "b2", type: "paragraph", text: "This document describes the REST API for SyncDoc." },
  { id: "b3", type: "heading", level: 2, text: "Authentication" },
  { id: "b4", type: "paragraph", text: "Click any text to edit it. Changes save when you click away." },
  { id: "b5", type: "list", ordered: false, items: ["Documents", "Blocks", "Users"] },
  { id: "b6", type: "code", language: "js", text: "const doc = await fetchDocument(id);\nconsole.log(doc.title);" },
  { id: "b7", type: "list", ordered: true, items: ["Open a document", "Edit a block", "Share the link"] },
];
