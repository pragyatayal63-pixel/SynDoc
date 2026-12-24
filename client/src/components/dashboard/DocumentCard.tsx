import { useState, type FormEvent } from 'react';
import {
  Check,
  FileText,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { DocumentStatus, SyncDocument } from '../../types/document';
import { formatRelativeDate } from '../../utils/date';

interface DocumentCardProps {
  document: SyncDocument;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onToggleStar: (id: string) => void;
  onMoveToTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
}

const STATUS_STYLES: Record<DocumentStatus, string> = {
  Synced: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Shared: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Draft: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function DocumentCard({
  document,
  onOpen,
  onRename,
  onToggleStar,
  onMoveToTrash,
  onRestore,
  onDeletePermanently,
}: DocumentCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(document.title);

  const handleRenameSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (draftTitle.trim()) {
      onRename(document.id, draftTitle.trim());
    }
    setIsRenaming(false);
  };

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-sm">
      <div>
        {/* Top Row: Icon + Status + Actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <FileText className="h-4 w-4" />
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                STATUS_STYLES[document.status]
              }`}
            >
              {document.status}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {!document.trashed && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleStar(document.id)}
                  className={`rounded-md p-1.5 transition-colors ${
                    document.starred
                      ? 'text-amber-500 hover:bg-amber-50'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                  }`}
                  title={document.starred ? 'Unstar document' : 'Star document'}
                  aria-label="Toggle star"
                >
                  <Star
                    className={`h-4 w-4 ${document.starred ? 'fill-amber-400' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftTitle(document.title);
                    setIsRenaming(true);
                  }}
                  className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  title="Rename document"
                  aria-label="Rename document"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveToTrash(document.id)}
                  className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  title="Move to trash"
                  aria-label="Move to trash"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {document.trashed && (
              <>
                <button
                  type="button"
                  onClick={() => onRestore(document.id)}
                  className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  title="Restore document"
                  aria-label="Restore document"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePermanently(document.id)}
                  className="rounded-md p-1.5 text-rose-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  title="Delete permanently"
                  aria-label="Delete permanently"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Title / Inline Rename */}
        <div className="mt-3">
          {isRenaming ? (
            <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                autoFocus
                className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm font-semibold text-slate-900 focus:border-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-slate-900 p-1 text-white hover:bg-slate-800"
                aria-label="Save title"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenaming(false)}
                className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Cancel rename"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => !document.trashed && onOpen(document.id)}
              disabled={document.trashed}
              className="w-full text-left"
            >
              <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-blue-600">
                {document.title}
              </h3>
            </button>
          )}
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {document.excerpt || 'Empty document'}
          </p>
        </div>
      </div>

      {/* Footer Metadata */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
            style={{ backgroundColor: document.owner.color }}
          >
            {document.owner.avatarInitials}
          </span>
          <span className="truncate font-medium text-slate-700">
            {document.owner.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {document.collaboratorCount > 1 && (
            <span
              className="inline-flex items-center gap-1 text-slate-400"
              title="Collaborators"
            >
              <Users className="h-3 w-3" />
              {document.collaboratorCount}
            </span>
          )}
          <span>{formatRelativeDate(document.updatedAt)}</span>
        </div>
      </div>
    </article>
  );
}
