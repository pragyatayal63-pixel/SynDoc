import { useState, type FormEvent } from 'react';
import { FilePlus2, X } from 'lucide-react';

interface CreateDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export function CreateDocumentModal({
  isOpen,
  onClose,
  onCreate,
}: CreateDocumentModalProps) {
  if (!isOpen) return null;

  return <CreateDocumentModalContent onClose={onClose} onCreate={onCreate} />;
}

function CreateDocumentModalContent({
  onClose,
  onCreate,
}: Omit<CreateDocumentModalProps, 'isOpen'>) {
  const [title, setTitle] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onCreate(title.trim() || 'Untitled Document');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-doc-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="create-doc-title"
                className="text-base font-semibold text-slate-900"
              >
                Create New Document
              </h2>
              <p className="text-xs text-slate-500">
                Start a blank collaborative document in your workspace.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="new-document-title"
              className="block text-xs font-medium text-slate-700"
            >
              Document Title
            </label>
            <input
              id="new-document-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., System Architecture RFC"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              Create &amp; Open
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
