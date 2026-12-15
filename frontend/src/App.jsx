import { useState } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import './App.css';

function App() {
  const [docs, setDocs] = useState([
    { id: 1, title: 'SyncDoc Architecture Notes' },
    { id: 2, title: 'AST Conflict Rules' },
  ]);
  const [activeDocId, setActiveDocId] = useState(1);

  const activeDoc = docs.find((d) => d.id === activeDocId) || docs[0];

  const handleTitleChange = (newTitle) => {
    setDocs(docs.map((d) => (d.id === activeDocId ? { ...d, title: newTitle } : d)));
  };

  const handleNewDoc = () => {
    const newId = Date.now();
    const newDoc = { id: newId, title: `Untitled Doc ${docs.length + 1}` };
    setDocs([newDoc, ...docs]);
    setActiveDocId(newId);
  };

  return (
    <div className="app-shell">
      <Navbar
        docTitle={activeDoc.title}
        setDocTitle={handleTitleChange}
        syncStatus="Synced"
      />
      <div className="workspace">
        <Sidebar
          docs={docs}
          activeDocId={activeDocId}
          onSelectDoc={setActiveDocId}
          onNewDoc={handleNewDoc}
        />
        <main className="editor-canvas">
          <h2>{activeDoc.title}</h2>
          <p className="placeholder-text">
            Collaborative editor area — AST sync & WebSockets will connect here.
          </p>
        </main>
      </div>
    </div>
  );
}

export default App;