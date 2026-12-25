import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

// Enable in-memory MongoDB for self-contained E2E verification
process.env.MONGODB_IN_MEMORY = 'true';

import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { seedInitialDocuments } from '../src/services/documentService.js';
import { lockService } from '../src/services/lockService.js';
import { startCollaborationServer } from '../src/websocket/collaborationServer.js';

async function waitFor(
  predicate: () => boolean,
  timeoutMs: number,
  label: string,
): Promise<void> {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`Timed out waiting for: ${label}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}

async function run(): Promise<void> {
  await connectDatabase({ inMemory: true });
  await seedInitialDocuments();

  const app = createApp();
  const httpServer = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const server = app.listen(0, () => resolve(server));
  });
  const httpPort = (httpServer.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${httpPort}/api`;

  const wss = await startCollaborationServer(0);
  const wsPort = (wss.address() as AddressInfo).port;
  const wsUrl = `ws://127.0.0.1:${wsPort}`;

  try {
    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; database: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.database, 'connected');

    // 2. Seeded documents listing (frontend compatible array)
    const listRes = await fetch(`${baseUrl}/documents`);
    assert.equal(listRes.status, 200);
    const docs = (await listRes.json()) as Array<{ id: string; title: string }>;
    assert.ok(docs.length >= 3);

    // 3. Get document by slugId "1"
    const doc1Res = await fetch(`${baseUrl}/documents/1`);
    assert.equal(doc1Res.status, 200);
    const doc1 = (await doc1Res.json()) as { id: string; blocks: unknown[] };
    assert.equal(doc1.id, '1');
    assert.ok(doc1.blocks.length > 0);

    // 4. Create new document
    const createRes = await fetch(`${baseUrl}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'E2E Test Spec',
        blocks: [
          { id: 'b1', type: 'heading', level: 1, text: 'E2E Heading' },
          { id: 'b2', type: 'paragraph', text: 'Initial paragraph' },
        ],
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: string; title: string };

    // 5. Reject malformed AST on PUT /content
    const badAstRes = await fetch(`${baseUrl}/documents/${created.id}/content`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ast: {
          type: 'doc',
          content: [{ type: 'heading', attrs: { level: 99 }, content: [] }],
        },
      }),
    });
    assert.equal(badAstRes.status, 400);

    // 6. Block lock acquire & conflict via REST
    const lock1 = await fetch(`${baseUrl}/documents/${created.id}/locks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockId: 'b1', userId: 'u1', userName: 'Alice' }),
    });
    assert.equal(lock1.status, 200);

    const lockConflict = await fetch(`${baseUrl}/documents/${created.id}/locks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockId: 'b1', userId: 'u2', userName: 'Bob' }),
    });
    assert.equal(lockConflict.status, 409);

    // 7. Yjs WebSocket sync + MongoDB persistence across disconnect/reconnect
    const room = `syncdoc-${created.id}`;
    const ydocA = new Y.Doc();
    const provA = new WebsocketProvider(wsUrl, room, ydocA, {
      WebSocketPolyfill: WebSocket as unknown as typeof globalThis.WebSocket,
    });
    await waitFor(() => provA.synced, 5000, 'Client A synced');

    ydocA.transact(() => {
      const m = new Y.Map<unknown>();
      m.set('id', 'b3');
      m.set('type', 'code');
      m.set('language', 'ts');
      m.set('text', new Y.Text('const persisted = true;'));
      ydocA.getArray('blocks').push([m]);
    });

    // Wait briefly for MongoDB update write, then disconnect Client A
    await new Promise((resolve) => setTimeout(resolve, 250));
    provA.destroy();
    ydocA.destroy();
    await new Promise((resolve) => setTimeout(resolve, 250));

    // Reconnect a brand new Client B and verify b3 was restored from MongoDB
    const ydocB = new Y.Doc();
    const provB = new WebsocketProvider(wsUrl, room, ydocB, {
      WebSocketPolyfill: WebSocket as unknown as typeof globalThis.WebSocket,
    });
    await waitFor(() => provB.synced, 5000, 'Client B synced after reconnect');

    const restoredBlocks = ydocB
      .getArray('blocks')
      .toArray()
      .map((item) => (item as Y.Map<unknown>).toJSON()) as Array<{ id: string }>;
    assert.ok(
      restoredBlocks.some((b) => b.id === 'b3'),
      'Expected b3 to be persisted in MongoDB and restored on reconnect',
    );
    provB.destroy();
    ydocB.destroy();

    // 8. Delete document
    const delRes = await fetch(`${baseUrl}/documents/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);

    console.log('PASS: e2eApiAndSync.test.ts (all 8 E2E checks passed)');
  } finally {
    lockService.destroy();
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    httpServer.closeAllConnections();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await disconnectDatabase();
  }
}

void run();
