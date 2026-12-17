import { useMemo, useState } from 'react';
import { FilePlus2, Search, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CreateDocumentModal } from '../components/dashboard/CreateDocumentModal';
import { DocumentList } from '../components/dashboard/DocumentList';
import { RecentDocuments } from '../components/dashboard/RecentDocuments';
import { AppLayout } from '../components/layout/AppLayout';
import { CURRENT_USER } from '../data/demoDocuments';
import { useAuthStore } from '../store/authStore';
import { useDocumentStore } from '../store/documentStore';
import type { WorkspaceSection } from '../types/document';

const SECTION_HEADINGS: Record<
  WorkspaceSection,
  { title: string; subtitle: string }
> = {
  all: {
    title: 'All Documents',
    subtitle: 'Create, organize, and collaborate on documents in real time.',
  },
  recent: {
    title: 'Recent Documents',
    subtitle: 'Documents you have recently opened or edited.',
  },
  shared: {
    title: 'Shared with Me',
    subtitle: 'Collaborative documents shared by your teammates.',
  },
  starred: {
    title: 'Starred Documents',
    subtitle: 'Your pinned and high-priority workspace documents.',
  },
  trash: {
    title: 'Trash',
    subtitle: 'Deleted documents can be restored or removed permanently.',
  },
};

export function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user) ?? CURRENT_USER;
  const documents = useDocumentStore((s) => s.documents);
  const activeSection = useDocumentStore((s) => s.activeSection);
  const searchQuery = useDocumentStore((s) => s.searchQuery);
  const setSearchQuery = useDocumentStore((s) => s.setSearchQuery);
  const createDocument = useDocumentStore((s) => s.createDocument);
  const renameDocument = useDocumentStore((s) => s.renameDocument);
  const toggleStarDocument = useDocumentStore((s) => s.toggleStarDocument);
  const moveToTrash = useDocumentStore((s) => s.moveToTrash);
  const restoreFromTrash = useDocumentStore((s) => s.restoreFromTrash);
  const deletePermanently = useDocumentStore((s) => s.deletePermanently);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const recentDocuments = useMemo(() => {
    return [...documents]
      .filter((d) => !d.trashed)
      .sort(
        (a, b) =>
          new Date(b.lastOpenedAt).getTime() -
          new Date(a.lastOpenedAt).getTime(),
      );
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const bySection = documents.filter((doc) => {
      if (activeSection === 'trash') return doc.trashed;
      if (doc.trashed) return false;
      if (activeSection === 'shared') return doc.sharedWithMe;
      if (activeSection === 'starred') return doc.starred;
      return true;
    });

    const sorted =
      activeSection === 'recent'
        ? [...bySection].sort(
            (a, b) =>
              new Date(b.lastOpenedAt).getTime() -
              new Date(a.lastOpenedAt).getTime(),
          )
        : [...bySection].sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
          );

    if (!query) return sorted;

    return sorted.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.excerpt.toLowerCase().includes(query) ||
        doc.owner.name.toLowerCase().includes(query),
    );
  }, [documents, activeSection, searchQuery]);

  const handleOpenDocument = (id: string) => {
    navigate(`/doc/${id}`);
  };

  const handleCreateDocument = (title: string) => {
    const created = createDocument({ title });
    setIsCreateModalOpen(false);
    navigate(`/doc/${created.id}`);
  };

  const heading = SECTION_HEADINGS[activeSection];

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {/* Welcome & Quick Create Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Yjs CRDT Collaborative Workspace
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {user.name.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {heading.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-all hover:border-slate-300 hover:bg-white hover:shadow-xs"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                Create New Document
              </span>
              <span className="block text-xs text-slate-500">
                Blank collaborative page
              </span>
            </div>
          </button>
        </section>

        {/* Mobile Search Bar */}
        <div className="relative md:hidden">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
        </div>

        {/* Recent Documents Section */}
        {activeSection === 'all' && !searchQuery.trim() && (
          <RecentDocuments
            documents={recentDocuments}
            onOpen={handleOpenDocument}
          />
        )}

        {/* Main Document Grid */}
        <section aria-labelledby="documents-list-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="documents-list-heading"
              className="text-sm font-semibold text-slate-900"
            >
              {heading.title}{' '}
              <span className="ml-1 text-xs font-normal text-slate-500">
                ({filteredDocuments.length})
              </span>
            </h2>
          </div>

          <DocumentList
            documents={filteredDocuments}
            emptyTitle={
              searchQuery.trim()
                ? 'No matching documents'
                : activeSection === 'trash'
                  ? 'Trash is empty'
                  : 'No documents here yet'
            }
            emptyDescription={
              searchQuery.trim()
                ? `No documents matched "${searchQuery}". Try another keyword.`
                : activeSection === 'trash'
                  ? 'Documents you delete will appear here.'
                  : 'Create a new collaborative document to get started.'
            }
            showCreateAction={activeSection !== 'trash' && !searchQuery.trim()}
            onCreateClick={() => setIsCreateModalOpen(true)}
            onOpen={handleOpenDocument}
            onRename={renameDocument}
            onToggleStar={toggleStarDocument}
            onMoveToTrash={moveToTrash}
            onRestore={restoreFromTrash}
            onDeletePermanently={deletePermanently}
          />
        </section>
      </div>

      <CreateDocumentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateDocument}
      />
    </AppLayout>
  );
}
