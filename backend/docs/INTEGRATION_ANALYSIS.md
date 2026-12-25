# SyncDoc Frontend–Backend Integration Analysis

## 1. Existing Frontend Features (Inspected in `client/`)
- **Document Dashboard (`App.jsx`, `DocumentList.jsx`)**:
  - Fetches document list via `fetchDocuments()` (`GET ${VITE_API_URL}/documents`), falling back to `sampleDocuments` if backend is unreachable.
  - Supports client-side search filtering by `title` and opening a document into the editor view.
- **Block-Based Document Editor (`Editor.jsx`, `BlockEditor.jsx`, `Block.jsx`)**:
  - Fetches a single document and its `blocks` array via `fetchDocument(id)` (`GET ${VITE_API_URL}/documents/:id`), falling back to `sampleBlocks` if backend is unreachable.
  - Renders 4 block types (`blocks/HeadingBlock.jsx`, `blocks/ParagraphBlock.jsx`, `blocks/CodeBlock.jsx`, `blocks/ListBlock.jsx`) using `contentEditable` with `onBlur` commit.
- **Real-Time Yjs CRDT Synchronization (`hooks/useSyncedBlocks.js`, `sync/textDiff.js`)**:
  - Connects via `WebsocketProvider` from `y-websocket` (`^3.1.0`) and `yjs` (`^13.6.33`) to `VITE_WS_URL` (default `ws://localhost:1234`), room name `` `syncdoc-${docId}` ``.
  - Stores blocks in `ydoc.getArray("blocks")`, where each item is a `Y.Map` and its `text` field is a `Y.Text` merged character-by-character via `applyTextDiff`.
  - Uses `ydoc.getMap("meta")` with `seeded: true` to seed initial blocks only once when a room is empty.
- **Presence & Block Locking (`PresenceBar.jsx`, `LockableBlock.jsx`, `sync/identity.js`)**:
  - Uses `provider.awareness` with fields:
    - `user`: `{ name: string, color: string }` (currently generated as `Guest <4-digit>` in `identity.js`).
    - `editing`: `string | null` (`blockId` currently focused).
    - `editingAt`: `number | null` (epoch ms when editing began).
  - Resolves lock ownership client-side via earliest `editingAt` (tie-breaker: lowest `clientId`).

## 2. Required Backend Functionality for Each Feature
- **Document Listing & Retrieval**: Serve persisted documents and block ASTs from MongoDB in the exact shape expected by `documentsApi.js`, plus full CRUD (`POST`, `PATCH`, `DELETE`, content save/retrieve) for Week 1 completeness.
- **AST Validation**: Validate block AST nodes (`heading`, `paragraph`, `code`, `list`, and recursive `doc`/`children` AST nodes) via Mongoose pre-save hooks and request validators.
- **Yjs CRDT WebSocket Server**: Run a `y-websocket`-compatible WebSocket server on port `1234` using `ws`, `yjs`, `y-protocols/sync`, and `y-protocols/awareness` for rooms `syncdoc-<docId>`.
- **CRDT Persistence**: Persist incremental Yjs binary updates (`DocumentUpdate` collection) and compacted Yjs state snapshots in MongoDB, restoring room state on initialization.
- **Operational Block Locking**: Dedicated backend `lockService` tracking `(docId, blockId, userId, clientId, expiresAt)` with TTL auto-expiration, exclusive lock checks, disconnect cleanup, and lock/unlock WebSocket/REST support.

## 3. Required REST API Endpoints
- `GET /api/health` — Server, MongoDB, and WebSocket room health status.
- `GET /api/documents` — Returns JSON array of documents (`_id`, `id`, `title`, `updatedAt`) matching `fetchDocuments()`.
- `GET /api/documents/:id` — Returns single document with `blocks` array matching `fetchDocument(id)`.
- `POST /api/documents` — Creates a new document with validated AST blocks.
- `PATCH /api/documents/:id` — Updates document metadata (`title`, etc.).
- `GET /api/documents/:id/content` — Retrieves document AST content (`blocks` / `ast`).
- `PUT /api/documents/:id/content` — Validates and saves document AST content.
- `DELETE /api/documents/:id` — Deletes a document and its Yjs updates.
- `POST /api/documents/import-markdown` — Converts Markdown into validated SyncDoc block AST JSON (Mid-Review requirement).
- `GET /api/documents/:id/locks` / `POST /api/documents/:id/locks` / `DELETE /api/documents/:id/locks/:blockId` — Operational block lock inspection & management.

## 4. Required WebSocket Events & Payload Structures
- **Primary Binary Protocol (`y-websocket` compatible on `ws://localhost:1234/syncdoc-<docId>`)**:
  - `messageSync (0)`: `syncStep1`, `syncStep2`, `update` (`y-protocols/sync`)
  - `messageAwareness (1)`: Awareness state updates (`{ user: { name, color }, editing, editingAt }`) (`y-protocols/awareness`)
- **Operational Block Lock Events (JSON text frames or dedicated `/ws/locks` / custom message channel)**:
  - `lock:acquire` `{ docId, blockId, userId, userName, clientId }`
  - `lock:release` `{ docId, blockId, userId, clientId }`
  - `lock:state` `{ docId, locks: BlockLock[] }`
  - `lock:expired` `{ docId, blockId }`

## 5. Required MongoDB Models
1. **`Document`**: `_id`, `slugId` (supports string IDs like `"1"`, `"2"`, `"3"` as well as `ObjectId`), `title`, `blocks` (frontend-compatible block array), `ast` (recursive AST root node), `yjsState` (Buffer, compacted Yjs state), `ownerId`, `createdAt`, `updatedAt`.
2. **`DocumentUpdate`**: `documentId`, `update` (Buffer, raw Yjs binary update), `clientId`, `createdAt`.
3. **`User`**: `name`, `email`, `color`, `createdAt`, `updatedAt` (lightweight collaborator identity model matching `localUser` + future auth readiness).

## 6. Authentication & User Identity Handling
- The existing `client/` has **no login flow**; `client/src/sync/identity.js` generates a per-tab `localUser` (`{ name: "Guest XXXX", color: "#..." }`).
- Therefore, REST endpoints should not block unauthenticated requests from `client/`, while supporting optional `x-user-id` / `x-user-name` headers and storing lightweight `User` records for collaborator tracking.

## 7. Integration Gaps & Recommendations
- **Gap 1 (Missing Create/Save calls in `client/src/api/documentsApi.js`)**: Currently `documentsApi.js` only has `fetchDocuments()` and `fetchDocument(id)`. We can add `createDocument` / `saveDocumentContent` helpers if needed without altering existing UI/design.
- **Gap 2 (String IDs `"1"`, `"2"`, `"3"` in `sampleDocuments`)**: `client/` uses `"1"`, `"2"`, `"3"` as sample IDs. Supporting both MongoDB `ObjectId` and `slugId` (and seeding initial demo documents on startup) ensures seamless compatibility.
- **Gap 3 (Awareness vs. Backend Block Locks)**: `BlockEditor.jsx` uses Yjs Awareness for UI locking; the backend will mirror and enforce operational locks with TTL expiration via `lockService` and expose lock state without breaking `y-websocket` binary frames.
