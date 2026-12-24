import "../documentList.css";

export default function DocumentList({ documents, onOpen }) {
  if (documents.length === 0) {
    return <p>No matching documents.</p>;
  }

  return (
    <ul className="doc-list">
      {documents.map((doc) => (
        <li key={doc.id}>
          <button className="doc-item" onClick={() => onOpen(doc)}>
            <span className="doc-title">{doc.title}</span>
            <span>Updated {doc.updatedAt}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
