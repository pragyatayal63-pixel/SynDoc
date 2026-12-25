# SyncDoc Backend Architecture & API Documentation

## 1. Backend Architecture Diagram

```mermaid
flowchart LR
  Client["React Frontend (client/)"]
  REST["Express REST API (:5000/api)"]
  WS["Yjs WebSocket Server (:1234)"]
  DocSvc["documentService + astService"]
  LockSvc["lockService (TTL Block Locks)"]
  YjsSvc["yjsService (CRDT State & Deltas)"]
  Mongo[("MongoDB: Document, DocumentUpdate, User")]

  Client -->|"HTTP JSON (CRUD, Locks, Markdown)"| REST
  Client -->|"Binary y-websocket (Sync & Awareness) + Lock JSON"| WS
  REST --> DocSvc
  REST --> LockSvc
  WS --> YjsSvc
  WS --> LockSvc
  DocSvc --> Mongo
  YjsSvc --> Mongo
```

## 2. Markdown-to-JSON Mapping

### Mapping Flow
```mermaid
flowchart TD
  MD["Markdown Text (# Heading, Paragraph, - List, ```code```)"]
  Parser["markdownToJson()"]
  AST["Recursive AST (type: doc, content: [...])"]
  Validator["validateAstNode()"]
  Blocks["Frontend ClientBlock[] (heading, paragraph, list, code)"]

  MD --> Parser
  Parser --> AST
  AST --> Validator
  Validator --> Blocks
```

### Example
**Markdown:**
```markdown
# Introduction

This is a collaborative document.
```

**Recursive AST JSON (`Document.ast`):**
```json
{
  "type": "doc",
  "content": [
    {
      "type": "heading",
      "attrs": { "id": "b1", "level": 1 },
      "content": [{ "type": "text", "text": "Introduction" }]
    },
    {
      "type": "paragraph",
      "attrs": { "id": "b2" },
      "content": [{ "type": "text", "text": "This is a collaborative document." }]
    }
  ]
}
```

**Frontend Block Array (`Document.blocks`):**
```json
[
  { "id": "b1", "type": "heading", "level": 1, "text": "Introduction" },
  { "id": "b2", "type": "paragraph", "text": "This is a collaborative document." }
]
```

## 3. REST API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns service, MongoDB connection status, and active Yjs room count |
| `GET` | `/documents` | Returns JSON array of document summaries (`_id`, `id`, `title`, `updatedAt`) |
| `POST` | `/documents` | Creates a document with validated `blocks` or `ast` (`201`) |
| `GET` | `/documents/:id` | Returns document metadata and `blocks` + `ast` (supports `slugId` or `ObjectId`) |
| `PATCH` | `/documents/:id` | Updates document metadata (`title`) |
| `GET` | `/documents/:id/content` | Retrieves document `blocks` and `ast` |
| `PUT` | `/documents/:id/content` | Validates and persists `blocks` or `ast` (`400` on invalid AST) |
| `DELETE` | `/documents/:id` | Deletes a document and its `DocumentUpdate` records |
| `POST` | `/documents/import-markdown` | Converts Markdown to validated `ast` + `blocks` (optionally saves as document) |
| `GET` | `/documents/:id/locks` | Lists active non-expired operational block locks |
| `POST` | `/documents/:id/locks` | Acquires an exclusive block lock (`409` if locked by another user) |
| `DELETE` | `/documents/:id/locks/:blockId` | Releases an operational block lock |

## 4. WebSocket Documentation

Endpoint: `ws://localhost:1234/syncdoc-<docId>`

### A. Yjs CRDT Binary Protocol (`y-websocket` v3 compatible)
- **Message Type `0` (`WS_MESSAGE_SYNC`)**:
  - `SyncStep1` / `SyncStep2` / incremental `Update` frames via `y-protocols/sync`.
  - Shared `Y.Doc` structures expected by `client/src/hooks/useSyncedBlocks.js`:
    - `ydoc.getArray("blocks")`: array of `Y.Map` blocks where `text` is a `Y.Text`.
    - `ydoc.getMap("meta")`: `{ seeded: boolean }`.
- **Message Type `1` (`WS_MESSAGE_AWARENESS`)**:
  - Broadcasts presence and active block editing state (`{ user: { name, color }, editing, editingAt }`).

### B. Operational Block Lock Events (JSON Text Frames)
- **Client -> Server**:
  - `{ "type": "lock:acquire", "blockId": "b1", "userId": "u1", "userName": "Alice", "clientId": 123 }`
  - `{ "type": "lock:release", "blockId": "b1", "userId": "u1" }`
  - `{ "type": "lock:list" }`
- **Server -> Client**:
  - `{ "type": "lock:acquired", "lock": { ... } }`
  - `{ "type": "lock:rejected", "lock": { ... }, "reason": "..." }`
  - `{ "type": "lock:released", "docId": "...", "blockId": "..." }`
  - `{ "type": "lock:expired", "docId": "...", "blockId": "..." }`
  - `{ "type": "lock:state", "docId": "...", "locks": [...] }`

## 5. MongoDB Schema Explanation
- **`Document` (`documents`)**: Stores `slugId` (unique sparse), `title`, `blocks` (frontend-compatible array), `ast` (recursive AST root `{ type: "doc", content: [...] }`), `yjsState` (`Buffer` compacted Yjs state), `ownerId`, and timestamps. A Mongoose `pre('save')` hook runs `validateClientBlocks()` and recursive `validateAstNode()`.
- **`DocumentUpdate` (`documentupdates`)**: Stores append-only incremental Yjs binary updates (`documentKey`, `update: Buffer`, `clientId`, `createdAt`) so updates are never lost on normal disconnects and are compacted into `Document.yjsState` when rooms close.
- **`User` (`users`)**: Lightweight collaborator identity (`name`, `email`, `color`) aligned with the frontend's `localUser` awareness model.
