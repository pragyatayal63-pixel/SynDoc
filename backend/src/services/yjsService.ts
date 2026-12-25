import * as Y from 'yjs';
import mongoose from 'mongoose';
import { DocumentModel } from '../models/Document.js';
import { DocumentUpdateModel } from '../models/DocumentUpdate.js';
import { logger } from '../utils/logger.js';
import type { ClientBlock } from '../types/ast.js';

const COMPACT_THRESHOLD = 50;

/**
 * Extracts the document key from a room name (e.g. "syncdoc-1" -> "1").
 */
export function roomNameToDocKey(roomName: string): string {
  return roomName.startsWith('syncdoc-')
    ? roomName.slice('syncdoc-'.length)
    : roomName;
}

function toYMap(block: ClientBlock): Y.Map<unknown> {
  const map = new Y.Map<unknown>();
  for (const [key, value] of Object.entries(block)) {
    map.set(key, key === 'text' && typeof value === 'string' ? new Y.Text(value) : value);
  }
  return map;
}

/**
 * Restores a Y.Doc from persisted MongoDB snapshot + incremental updates.
 * Falls back to seeding from Document.blocks if no Yjs state exists yet.
 */
export async function loadYDocState(roomName: string, ydoc: Y.Doc): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  const docKey = roomNameToDocKey(roomName);
  const query = mongoose.Types.ObjectId.isValid(docKey)
    ? { $or: [{ slugId: docKey }, { _id: docKey }] }
    : { slugId: docKey };

  const doc = await DocumentModel.findOne(query);

  if (doc?.yjsState && doc.yjsState.length > 0) {
    Y.applyUpdate(ydoc, new Uint8Array(doc.yjsState), 'mongodb-restore');
  }

  const updates = await DocumentUpdateModel.find({ documentKey: docKey }).sort({
    createdAt: 1,
  });

  if (updates.length > 0) {
    ydoc.transact(() => {
      for (const record of updates) {
        Y.applyUpdate(ydoc, new Uint8Array(record.update), 'mongodb-restore');
      }
    }, 'mongodb-restore');
  }

  // If neither snapshot nor updates existed, seed from Document.blocks if present
  const yblocks = ydoc.getArray('blocks');
  const meta = ydoc.getMap('meta');
  if (yblocks.length === 0 && doc?.blocks && doc.blocks.length > 0 && !meta.get('seeded')) {
    ydoc.transact(() => {
      yblocks.push(doc.blocks.map(toYMap));
      meta.set('seeded', true);
    }, 'mongodb-restore');
  }
}

/**
 * Persists an incremental Yjs update to MongoDB and compacts when threshold is exceeded.
 */
export async function persistYjsUpdate(
  roomName: string,
  update: Uint8Array,
  clientId?: number,
): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  const docKey = roomNameToDocKey(roomName);
  await DocumentUpdateModel.create({
    documentKey: docKey,
    update: Buffer.from(update),
    clientId,
  });

  const count = await DocumentUpdateModel.countDocuments({ documentKey: docKey });
  if (count >= COMPACT_THRESHOLD) {
    logger.info('Compacting Yjs updates for room', { roomName, count });
  }
}

/**
 * Compacts the current full Y.Doc state into Document.yjsState and clears old deltas.
 */
export async function compactYDocState(roomName: string, ydoc: Y.Doc): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  const docKey = roomNameToDocKey(roomName);
  const query = mongoose.Types.ObjectId.isValid(docKey)
    ? { $or: [{ slugId: docKey }, { _id: docKey }] }
    : { slugId: docKey };

  const stateVectorBuffer = Buffer.from(Y.encodeStateAsUpdate(ydoc));
  const blocksJson = ydoc.getArray('blocks').toArray().map((item) => {
    const map = item as Y.Map<unknown>;
    return map.toJSON() as ClientBlock;
  });

  const doc = await DocumentModel.findOne(query);
  if (doc) {
    doc.yjsState = stateVectorBuffer;
    if (blocksJson.length > 0) {
      doc.blocks = blocksJson;
    }
    await doc.save();
  }

  await DocumentUpdateModel.deleteMany({ documentKey: docKey });
}
