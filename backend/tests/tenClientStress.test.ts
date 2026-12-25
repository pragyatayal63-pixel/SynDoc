import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { startCollaborationServer } from '../src/websocket/collaborationServer.js';

const CLIENT_COUNT = 10;
const ROOM_NAME = 'syncdoc-stress-10-clients';

interface ClientHarness {
  index: number;
  ydoc: Y.Doc;
  provider: WebsocketProvider;
  connected: boolean;
  disconnectedCount: number;
}

function createBlockMap(id: string, type: 'paragraph' | 'code', text: string): Y.Map<unknown> {
  const map = new Y.Map<unknown>();
  map.set('id', id);
  map.set('type', type);
  if (type === 'code') {
    map.set('language', 'ts');
  }
  map.set('text', new Y.Text(text));
  return map;
}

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
  const startedAt = Date.now();
  const wss = await startCollaborationServer(0);
  const address = wss.address() as AddressInfo;
  const wsUrl = `ws://127.0.0.1:${address.port}`;

  const clients: ClientHarness[] = [];

  try {
    // 1. Connect 10 independent WebSocket clients to the same room
    for (let i = 0; i < CLIENT_COUNT; i += 1) {
      const ydoc = new Y.Doc();
      const provider = new WebsocketProvider(wsUrl, ROOM_NAME, ydoc, {
        WebSocketPolyfill: WebSocket as unknown as typeof globalThis.WebSocket,
      });

      const harness: ClientHarness = {
        index: i,
        ydoc,
        provider,
        connected: false,
        disconnectedCount: 0,
      };

      provider.on('status', (evt: { status: string }) => {
        if (evt.status === 'connected') {
          harness.connected = true;
        } else if (evt.status === 'disconnected') {
          harness.disconnectedCount += 1;
        }
      });

      provider.awareness.setLocalStateField('user', {
        name: `StressClient-${i + 1}`,
        color: '#1c7ed6',
      });

      clients.push(harness);
    }

    await waitFor(
      () => clients.every((c) => c.connected && c.provider.synced),
      10_000,
      'all 10 clients to connect and sync',
    );

    // 2. Seed one shared paragraph from Client 0
    clients[0].ydoc.transact(() => {
      clients[0].ydoc
        .getArray('blocks')
        .push([createBlockMap('shared-b0', 'paragraph', 'Base:')]);
    });

    await waitFor(
      () => clients.every((c) => c.ydoc.getArray('blocks').length === 1),
      5_000,
      'initial shared block propagation',
    );

    // 3. All 10 clients concurrently add an independent block AND append to the shared block
    await Promise.all(
      clients.map(
        (client) =>
          new Promise<void>((resolve) => {
            setTimeout(() => {
              client.ydoc.transact(() => {
                const yblocks = client.ydoc.getArray('blocks');
                const blockType = client.index % 2 === 0 ? 'paragraph' : 'code';
                yblocks.push([
                  createBlockMap(
                    `client-${client.index}-block`,
                    blockType,
                    `Contribution from client ${client.index + 1}`,
                  ),
                ]);

                const sharedMap = yblocks.get(0) as Y.Map<unknown> | undefined;
                const sharedText = sharedMap?.get('text');
                if (sharedText instanceof Y.Text) {
                  sharedText.insert(sharedText.length, ` [C${client.index + 1}]`);
                }
              });
              resolve();
            }, client.index * 10);
          }),
      ),
    );

    // 4. Wait for full CRDT convergence across all 10 clients
    const expectedBlockCount = CLIENT_COUNT + 1;
    await waitFor(
      () =>
        clients.every(
          (c) => c.ydoc.getArray('blocks').length === expectedBlockCount,
        ),
      10_000,
      'all 11 blocks to converge across 10 clients',
    );

    const canonicalSnapshot = JSON.stringify(
      clients[0].ydoc
        .getArray('blocks')
        .toArray()
        .map((m) => (m as Y.Map<unknown>).toJSON()),
    );

    for (const client of clients) {
      const clientSnapshot = JSON.stringify(
        client.ydoc
          .getArray('blocks')
          .toArray()
          .map((m) => (m as Y.Map<unknown>).toJSON()),
      );
      assert.equal(
        clientSnapshot,
        canonicalSnapshot,
        `Client ${client.index + 1} diverged from canonical state`,
      );
    }

    const parsed = JSON.parse(canonicalSnapshot) as Array<{
      id: string;
      text: string;
    }>;

    // Verify all 10 independent blocks and all 10 inline shared-text edits survived
    for (let i = 0; i < CLIENT_COUNT; i += 1) {
      const foundBlock = parsed.find((b) => b.id === `client-${i}-block`);
      assert.ok(foundBlock, `Missing independent block for client ${i + 1}`);
      assert.ok(
        parsed[0].text.includes(`[C${i + 1}]`),
        `Missing concurrent shared-text edit [C${i + 1}]`,
      );
    }

    const durationMs = Date.now() - startedAt;
    console.log(
      JSON.stringify(
        {
          test: 'tenClientStress.test.ts',
          status: 'PASS',
          clientsConnected: clients.length,
          expectedBlocks: expectedBlockCount,
          convergedBlocks: parsed.length,
          sharedBlockTextLength: parsed[0].text.length,
          unexpectedDisconnections: clients.reduce(
            (sum, c) => sum + c.disconnectedCount,
            0,
          ),
          durationMs,
        },
        null,
        2,
      ),
    );
  } finally {
    for (const client of clients) {
      client.provider.destroy();
      client.ydoc.destroy();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
  }
}

void run();
