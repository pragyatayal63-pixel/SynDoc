import "../documentList.css";

export default function DocumentList({ documents }) {
  if (documents.length === 0) {
    return <p>No matching documents.</p>;
  }

  return (
    <ul className="doc-list">
      {documents.map((doc) => (
        <li key={doc.id} className="doc-item">
          <span className="doc-title">{doc.title}</span>
          <span>Updated {doc.updatedAt}</span>
        </li>
      ))}
    </ul>
  );
}
