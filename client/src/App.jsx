import { useState } from "react";
import Header from "./components/Header";
import DocumentList from "./components/DocumentList";
import { sampleDocuments } from "./data/sampleDocuments";

export default function App() {
  const [search, setSearch] = useState("");

  const visible = sampleDocuments.filter((doc) =>
    doc.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <Header />
      <main className="page">
        <h1>Your documents</h1>
        <input
          className="search"
          type="search"
          placeholder="Search documents"
          aria-label="Search documents"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <DocumentList documents={visible} />
      </main>
    </>
  );
}
