import { useState } from "react";
import Header from "./components/Header";
import DocumentList from "./components/DocumentList";
import Editor from "./components/Editor";
import { sampleDocuments } from "./data/sampleDocuments";

export default function App() {
  const [search, setSearch] = useState("");
  const [openDoc, setOpenDoc] = useState(null);

  const visible = sampleDocuments.filter((doc) =>
    doc.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <Header />
      <main className="page">
        {openDoc ? (
          <Editor document={openDoc} onBack={() => setOpenDoc(null)} />
        ) : (
          <>
            <h1>Your documents</h1>
            <input
              className="search"
              type="search"
              placeholder="Search documents"
              aria-label="Search documents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <DocumentList documents={visible} onOpen={setOpenDoc} />
          </>
        )}
      </main>
    </>
  );
}
