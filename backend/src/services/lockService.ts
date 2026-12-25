import { EventEmitter } from 'node:events';
import { env } from '../config/env.js';

export interface BlockLock {
  docId: string;
  blockId: string;
  userId: string;
  userName: string;
  clientId?: number;
  acquiredAt: number;
  expiresAt: number;
}

export interface AcquireLockInput {
  docId: string;
  blockId: string;
  userId: string;
  userName: string;
  clientId?: number;
  ttlMs?: number;
}

export interface LockAcquireResult {
  acquired: boolean;
  lock: BlockLock;
  reason?: string;
}

/**
 * In-memory operational block locking manager with TTL expiration and
 * disconnect cleanup. Separate from Yjs CRDT conflict resolution.
 */
export class LockService extends EventEmitter {
  private readonly locksByDoc = new Map<string, Map<string, BlockLock>>();
  private readonly cleanupTimer: NodeJS.Timeout;

  constructor(private readonly defaultTtlMs: number = env.lockTtlMs) {
    super();
    this.cleanupTimer = setInterval(() => {
      this.purgeExpiredLocks();
    }, 5_000);
    this.cleanupTimer.unref();
  }

  private getDocMap(docId: string): Map<string, BlockLock> {
    let map = this.locksByDoc.get(docId);
    if (!map) {
      map = new Map<string, BlockLock>();
      this.locksByDoc.set(docId, map);
    }
    return map;
  }

  purgeExpiredLocks(now: number = Date.now()): BlockLock[] {
    const expired: BlockLock[] = [];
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

  acquireLock(input: AcquireLockInput): LockAcquireResult {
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

    const nextLock: BlockLock = {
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

  releaseLock(docId: string, blockId: string, userId?: string): boolean {
    this.purgeExpiredLocks();
    const docLocks = this.locksByDoc.get(docId);
    if (!docLocks) return false;

    const existing = docLocks.get(blockId);
    if (!existing) return false;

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

  releaseLocksByClient(clientId: number): BlockLock[] {
    const released: BlockLock[] = [];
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

  getLocks(docId: string): BlockLock[] {
    this.purgeExpiredLocks();
    const docLocks = this.locksByDoc.get(docId);
    return docLocks ? Array.from(docLocks.values()) : [];
  }

  clearAll(): void {
    this.locksByDoc.clear();
  }

  destroy(): void {
    clearInterval(this.cleanupTimer);
    this.locksByDoc.clear();
  }
}

export const lockService = new LockService();
