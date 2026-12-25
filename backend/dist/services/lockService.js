import { EventEmitter } from 'node:events';
import { env } from '../config/env.js';
/**
 * In-memory operational block locking manager with TTL expiration and
 * disconnect cleanup. Separate from Yjs CRDT conflict resolution.
 */
export class LockService extends EventEmitter {
    defaultTtlMs;
    locksByDoc = new Map();
    cleanupTimer;
    constructor(defaultTtlMs = env.lockTtlMs) {
        super();
        this.defaultTtlMs = defaultTtlMs;
        this.cleanupTimer = setInterval(() => {
            this.purgeExpiredLocks();
        }, 5_000);
        this.cleanupTimer.unref();
    }
    getDocMap(docId) {
        let map = this.locksByDoc.get(docId);
        if (!map) {
            map = new Map();
            this.locksByDoc.set(docId, map);
        }
        return map;
    }
    purgeExpiredLocks(now = Date.now()) {
        const expired = [];
        for (const [docId, docLocks] of this.locksByDoc.entries()) {
            for (const [blockId, lock] of docLocks.entries()) {
                if (lock.expiresAt <= now) {
                    docLocks.delete(blockId);
                    expired.push(lock);
                    this.emit('lock:expired', lock);
                }
            }
            if (docLocks.size === 0) {
                this.locksByDoc.delete(docId);
            }
        }
        return expired;
    }
    acquireLock(input) {
        const now = Date.now();
        this.purgeExpiredLocks(now);
        const docLocks = this.getDocMap(input.docId);
        const existing = docLocks.get(input.blockId);
        const ttl = input.ttlMs ?? this.defaultTtlMs;
        if (existing && existing.userId !== input.userId) {
            return {
                acquired: false,
                lock: existing,
                reason: `Block "${input.blockId}" is currently locked by ${existing.userName}`,
            };
        }
        const nextLock = {
            docId: input.docId,
            blockId: input.blockId,
            userId: input.userId,
            userName: input.userName,
            clientId: input.clientId,
            acquiredAt: existing ? existing.acquiredAt : now,
            expiresAt: now + ttl,
        };
        docLocks.set(input.blockId, nextLock);
        this.emit('lock:acquired', nextLock);
        return { acquired: true, lock: nextLock };
    }
    releaseLock(docId, blockId, userId) {
        this.purgeExpiredLocks();
        const docLocks = this.locksByDoc.get(docId);
        if (!docLocks)
            return false;
        const existing = docLocks.get(blockId);
        if (!existing)
            return false;
        if (userId && existing.userId !== userId) {
            return false;
        }
        docLocks.delete(blockId);
        if (docLocks.size === 0) {
            this.locksByDoc.delete(docId);
        }
        this.emit('lock:released', existing);
        return true;
    }
    releaseLocksByClient(clientId) {
        const released = [];
        for (const [docId, docLocks] of this.locksByDoc.entries()) {
            for (const [blockId, lock] of docLocks.entries()) {
                if (lock.clientId === clientId) {
                    docLocks.delete(blockId);
                    released.push(lock);
                    this.emit('lock:released', lock);
                }
            }
            if (docLocks.size === 0) {
                this.locksByDoc.delete(docId);
            }
        }
        return released;
    }
    getLocks(docId) {
        this.purgeExpiredLocks();
        const docLocks = this.locksByDoc.get(docId);
        return docLocks ? Array.from(docLocks.values()) : [];
    }
    clearAll() {
        this.locksByDoc.clear();
    }
    destroy() {
        clearInterval(this.cleanupTimer);
        this.locksByDoc.clear();
    }
}
export const lockService = new LockService();
