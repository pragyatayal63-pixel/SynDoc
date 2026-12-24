import { Clock, FileText } from 'lucide-react';
import type { SyncDocument } from '../../types/document';
import { formatRelativeDate } from '../../utils/date';

interface RecentDocumentsProps {
  documents: SyncDocument[];
  onOpen: (id: string) => void;
}

export function RecentDocuments({ documents, onOpen }: RecentDocumentsProps) {
  if (documents.length === 0) return null;

  return (
    <section aria-labelledby="recent-docs-heading">
      <div className="mb-3 flex items-center gap-2">
        <Clock className="h-4 w-4 text-slate-400" />
        <h2
          id="recent-docs-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Recent Documents
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {documents.slice(0, 4).map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => onOpen(doc.id)}
            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-all hover:border-slate-300 hover:shadow-xs"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {doc.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Opened {formatRelativeDate(doc.lastOpenedAt)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
