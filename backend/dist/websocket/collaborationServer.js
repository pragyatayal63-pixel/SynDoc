import { WebSocketServer } from 'ws';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { env } from '../config/env.js';
import { lockService } from '../services/lockService.js';
import { compactYDocState, loadYDocState, persistYjsUpdate, roomNameToDocKey, } from '../services/yjsService.js';
import { logger } from '../utils/logger.js';
import { WS_MESSAGE_AWARENESS, WS_MESSAGE_SYNC, } from './collaborationEvents.js';
const rooms = new Map();
function sendBinary(conn, data) {
    if (conn.readyState === conn.OPEN) {
        conn.send(data, (err) => {
            if (err) {
                logger.warn('WebSocket send failed', { error: err.message });
            }
        });
    }
}
function sendJson(conn, payload) {
    if (conn.readyState === conn.OPEN) {
        conn.send(JSON.stringify(payload));
    }
}
function broadcastJson(room, payload) {
    const serialized = JSON.stringify(payload);
    for (const conn of room.conns.keys()) {
        if (conn.readyState === conn.OPEN) {
            conn.send(serialized);
        }
    }
}
function getOrCreateRoom(roomName) {
    const existing = rooms.get(roomName);
    if (existing)
        return existing;
    const doc = new Y.Doc();
    const awareness = new awarenessProtocol.Awareness(doc);
    awareness.setLocalState(null);
    const room = {
        name: roomName,
        doc,
        awareness,
        conns: new Map(),
        initPromise: Promise.resolve(),
    };
    doc.on('update', (update, origin) => {
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, WS_MESSAGE_SYNC);
        syncProtocol.writeUpdate(encoder, update);
        const message = encoding.toUint8Array(encoder);
        for (const conn of room.conns.keys()) {
            if (conn !== origin) {
                sendBinary(conn, message);
            }
        }
        if (origin !== 'mongodb-restore') {
            void persistYjsUpdate(roomName, update).catch((err) => {
                logger.error('Failed to persist Yjs update', {
                    roomName,
                    error: err instanceof Error ? err.message : String(err),
                });
            });
        }
    });
    awareness.on('update', ({ added, updated, removed, }, origin) => {
        const changedClients = added.concat(updated, removed);
        const connControlledIds = origin && room.conns.has(origin)
            ? room.conns.get(origin)
            : undefined;
        if (connControlledIds) {
            for (const id of added)
                connControlledIds.add(id);
            for (const id of removed)
                connControlledIds.delete(id);
        }
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, WS_MESSAGE_AWARENESS);
        encoding.writeVarUint8Array(encoder, awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients));
        const buff = encoding.toUint8Array(encoder);
        for (const conn of room.conns.keys()) {
            sendBinary(conn, buff);
        }
    });
    room.initPromise = loadYDocState(roomName, doc).catch((err) => {
        logger.error('Failed to restore room state from MongoDB', {
            roomName,
            error: err instanceof Error ? err.message : String(err),
        });
    });
    rooms.set(roomName, room);
    return room;
}
function handleBinaryMessage(room, conn, data) {
    const decoder = decoding.createDecoder(data);
    const messageType = decoding.readVarUint(decoder);
    if (messageType === WS_MESSAGE_SYNC) {
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, WS_MESSAGE_SYNC);
        syncProtocol.readSyncMessage(decoder, encoder, room.doc, conn);
        if (encoding.length(encoder) > 1) {
            sendBinary(conn, encoding.toUint8Array(encoder));
        }
    }
    else if (messageType === WS_MESSAGE_AWARENESS) {
        const update = decoding.readVarUint8Array(decoder);
        awarenessProtocol.applyAwarenessUpdate(room.awareness, update, conn);
    }
}
function handleTextLockMessage(room, conn, rawText) {
    let msg;
    try {
        msg = JSON.parse(rawText);
    }
    catch {
        sendJson(conn, { type: 'error', message: 'Invalid JSON frame' });
        return;
    }
    const docId = roomNameToDocKey(room.name);
    if (msg.type === 'lock:list') {
        sendJson(conn, {
            type: 'lock:state',
            docId,
            locks: lockService.getLocks(docId),
        });
        return;
    }
    if (msg.type === 'lock:acquire' && msg.blockId && msg.userId && msg.userName) {
        const result = lockService.acquireLock({
            docId,
            blockId: msg.blockId,
            userId: msg.userId,
            userName: msg.userName,
            clientId: msg.clientId,
        });
        if (result.acquired) {
            broadcastJson(room, { type: 'lock:acquired', lock: result.lock });
        }
        else {
            sendJson(conn, {
                type: 'lock:rejected',
                lock: result.lock,
                reason: result.reason,
            });
        }
        return;
    }
    if (msg.type === 'lock:release' && msg.blockId) {
        const released = lockService.releaseLock(docId, msg.blockId, msg.userId);
        if (released) {
            broadcastJson(room, {
                type: 'lock:released',
                docId,
                blockId: msg.blockId,
            });
        }
    }
}
export function getActiveRoomCount() {
    return rooms.size;
}
export function startCollaborationServer(port = env.wsPort) {
    return new Promise((resolve) => {
        const wss = new WebSocketServer({ port });
        const onLockExpired = (lock) => {
            const room = rooms.get(`syncdoc-${lock.docId}`) ?? rooms.get(lock.docId);
            if (room) {
                broadcastJson(room, {
                    type: 'lock:expired',
                    docId: lock.docId,
                    blockId: lock.blockId,
                });
            }
        };
        lockService.on('lock:expired', onLockExpired);
        wss.on('connection', (conn, req) => {
            const urlPath = (req.url ?? '/default').split('?')[0];
            const roomName = decodeURIComponent(urlPath.replace(/^\/+/, '')) || 'default';
            const room = getOrCreateRoom(roomName);
            const controlledIds = new Set();
            room.conns.set(conn, controlledIds);
            let isReady = false;
            const pendingMessages = [];
            const processMessage = (raw, isBinary) => {
                if (isBinary) {
                    const bytes = Array.isArray(raw)
                        ? Buffer.concat(raw)
                        : Buffer.isBuffer(raw)
                            ? raw
                            : new Uint8Array(raw);
                    handleBinaryMessage(room, conn, bytes);
                }
                else {
                    const text = Array.isArray(raw)
                        ? Buffer.concat(raw).toString('utf8')
                        : Buffer.isBuffer(raw)
                            ? raw.toString('utf8')
                            : Buffer.from(raw).toString('utf8');
                    handleTextLockMessage(room, conn, text);
                }
            };
            conn.on('message', (raw, isBinary) => {
                try {
                    if (!isReady) {
                        pendingMessages.push({ raw, isBinary });
                        return;
                    }
                    processMessage(raw, isBinary);
                }
                catch (err) {
                    logger.error('WebSocket message handling error', {
                        roomName,
                        error: err instanceof Error ? err.message : String(err),
                    });
                }
            });
            void room.initPromise.then(() => {
                if (conn.readyState !== conn.OPEN)
                    return;
                // Send initial SyncStep1
                const syncEncoder = encoding.createEncoder();
                encoding.writeVarUint(syncEncoder, WS_MESSAGE_SYNC);
                syncProtocol.writeSyncStep1(syncEncoder, room.doc);
                sendBinary(conn, encoding.toUint8Array(syncEncoder));
                // Send current awareness states if any
                const awarenessStates = room.awareness.getStates();
                if (awarenessStates.size > 0) {
                    const awEncoder = encoding.createEncoder();
                    encoding.writeVarUint(awEncoder, WS_MESSAGE_AWARENESS);
                    encoding.writeVarUint8Array(awEncoder, awarenessProtocol.encodeAwarenessUpdate(room.awareness, Array.from(awarenessStates.keys())));
                    sendBinary(conn, encoding.toUint8Array(awEncoder));
                }
                isReady = true;
                for (const msg of pendingMessages) {
                    try {
                        processMessage(msg.raw, msg.isBinary);
                    }
                    catch (err) {
                        logger.error('Queued WebSocket message handling error', {
                            roomName,
                            error: err instanceof Error ? err.message : String(err),
                        });
                    }
                }
                pendingMessages.length = 0;
            });
            conn.on('close', () => {
                const ids = room.conns.get(conn);
                room.conns.delete(conn);
                if (ids && ids.size > 0) {
                    const clientIds = Array.from(ids);
                    awarenessProtocol.removeAwarenessStates(room.awareness, clientIds, null);
                    for (const cid of clientIds) {
                        lockService.releaseLocksByClient(cid);
                    }
                }
                if (room.conns.size === 0) {
                    void compactYDocState(roomName, room.doc)
                        .catch((err) => {
                        logger.error('Error compacting room state on close', {
                            roomName,
                            error: err instanceof Error ? err.message : String(err),
                        });
                    })
                        .finally(() => {
                        room.awareness.destroy();
                        room.doc.destroy();
                        rooms.delete(roomName);
                    });
                }
            });
            conn.on('error', (err) => {
                logger.warn('WebSocket client error', {
                    roomName,
                    error: err.message,
                });
            });
        });
        wss.on('listening', () => {
            logger.info(`Yjs WebSocket collaboration server listening on ws://localhost:${port}`);
            resolve(wss);
        });
        wss.on('close', () => {
            lockService.off('lock:expired', onLockExpired);
        });
    });
}
