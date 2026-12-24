import { useEffect, useState } from "react";
import Header from "./components/Header";
import DocumentList from "./components/DocumentList";
import Editor from "./components/Editor";
import { fetchDocuments } from "./api/documentsApi";
import { sampleDocuments } from "./data/sampleDocuments";
import "./status.css";

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(false);
  const [search, setSearch] = useState("");
  const [openDoc, setOpenDoc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchDocuments()
      .then((docs) => !cancelled && setDocuments(docs))
      .catch(() => {
        if (cancelled) return;
        setDocuments(sampleDocuments);
        setUsingSample(true);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = documents.filter((doc) =>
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
            {usingSample && (
              <p className="notice">
                Backend not connected. Showing sample data.
              </p>
            )}
            <input
              className="search"
              type="search"
              placeholder="Search documents"
              aria-label="Search documents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {loading ? (
              <p>Loading documents...</p>
            ) : (
              <DocumentList documents={visible} onOpen={setOpenDoc} />
            )}
          </>
        )}
      </main>
    </>
  );
}
