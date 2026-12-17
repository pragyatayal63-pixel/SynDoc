import { useEffect } from 'react';
import { FileQuestion } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DocumentEditor } from '../components/editor/DocumentEditor';
import { AppLayout } from '../components/layout/AppLayout';
import { useCollaboration } from '../hooks/useCollaboration';
import { useYjs } from '../hooks/useYjs';
import { useDocumentStore } from '../store/documentStore';

export function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const document = useDocumentStore((s) =>
    s.documents.find((doc) => doc.id === id),
  );
  const renameDocument = useDocumentStore((s) => s.renameDocument);
  const toggleStarDocument = useDocumentStore((s) => s.toggleStarDocument);
  const updateDocumentContent = useDocumentStore((s) => s.updateDocumentContent);
  const markDocumentOpened = useDocumentStore((s) => s.markDocumentOpened);

  const { ydoc, provider, wsUrl, roomId, isReady } = useYjs(
    document && !document.trashed ? document.id : undefined,
  );

  const collaboration = useCollaboration({
    ydoc,
    provider,
    wsUrl,
    roomId,
  });

  const docId = document?.id;
  const isTrashed = document?.trashed;

  useEffect(() => {
    if (docId && !isTrashed) {
      markDocumentOpened(docId);
    }
  }, [docId, isTrashed, markDocumentOpened]);

  if (!document || document.trashed) {
    return (
      <AppLayout documentTitle="Document Not Found">
        <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-24 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileQuestion className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-slate-900">
            Document not found
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            This document may have been moved to Trash or does not exist in your workspace.
          </p>
          <Link
            to="/"
            className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout documentTitle={document.title}>
      {isReady && ydoc && provider ? (
        <DocumentEditor
          key={document.id}
          document={document}
          ydoc={ydoc}
          provider={provider}
          collaboration={collaboration}
          onRenameTitle={(title) => renameDocument(document.id, title)}
          onToggleStar={() => toggleStarDocument(document.id)}
          onPersistSnapshot={(html) => updateDocumentContent(document.id, html)}
        />
      ) : (
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
          <div className="min-h-[520px] animate-pulse rounded-xl border border-slate-200 bg-white p-8" />
        </div>
      )}
    </AppLayout>
  );
}
