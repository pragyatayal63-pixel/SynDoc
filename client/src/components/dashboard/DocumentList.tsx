import { FilePlus2, FolderSearch } from 'lucide-react';
import type { SyncDocument } from '../../types/document';
import { DocumentCard } from './DocumentCard';

interface DocumentListProps {
  documents: SyncDocument[];
  emptyTitle: string;
  emptyDescription: string;
  showCreateAction?: boolean;
  onCreateClick?: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onToggleStar: (id: string) => void;
  onMoveToTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
}

export function DocumentList({
  documents,
  emptyTitle,
  emptyDescription,
  showCreateAction = false,
  onCreateClick,
  onOpen,
  onRename,
  onToggleStar,
  onMoveToTrash,
  onRestore,
  onDeletePermanently,
}: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <FolderSearch className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-slate-900">
          {emptyTitle}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-slate-500">
          {emptyDescription}
        </p>
        {showCreateAction && onCreateClick && (
          <button
            type="button"
            onClick={onCreateClick}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            <FilePlus2 className="h-4 w-4" />
            Create Document
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {documents.map((doc) => (
        <DocumentCard
          key={doc.id}
          document={doc}
          onOpen={onOpen}
          onRename={onRename}
          onToggleStar={onToggleStar}
          onMoveToTrash={onMoveToTrash}
          onRestore={onRestore}
          onDeletePermanently={onDeletePermanently}
        />
      ))}
    </div>
  );
}
