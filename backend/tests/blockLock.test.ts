import assert from 'node:assert/strict';
import { LockService } from '../src/services/lockService.js';

async function run(): Promise<void> {
  const service = new LockService(150);

  try {
    // 1. User A acquires lock
    const first = service.acquireLock({
      docId: 'doc-1',
      blockId: 'b1',
      userId: 'user-a',
      userName: 'Alice',
      clientId: 101,
    });
    assert.equal(first.acquired, true);

    // 2. User B cannot acquire the same lock
    const conflict = service.acquireLock({
      docId: 'doc-1',
      blockId: 'b1',
      userId: 'user-b',
      userName: 'Bob',
      clientId: 102,
    });
    assert.equal(conflict.acquired, false);
    assert.equal(conflict.lock.userId, 'user-a');

    // 3. User A refreshes/re-acquires same lock
    const renew = service.acquireLock({
      docId: 'doc-1',
      blockId: 'b1',
      userId: 'user-a',
      userName: 'Alice',
      clientId: 101,
    });
    assert.equal(renew.acquired, true);

    // 4. User A releases lock -> User B can now acquire
    assert.equal(service.releaseLock('doc-1', 'b1', 'user-a'), true);
    const second = service.acquireLock({
      docId: 'doc-1',
      blockId: 'b1',
      userId: 'user-b',
      userName: 'Bob',
      clientId: 102,
      ttlMs: 80,
    });
    assert.equal(second.acquired, true);

    // 5. Wait for TTL expiration -> lock auto-expires
    await new Promise((resolve) => setTimeout(resolve, 110));
    const remaining = service.getLocks('doc-1');
    assert.equal(remaining.length, 0);

    // 6. Disconnect cleanup by clientId
    service.acquireLock({
      docId: 'doc-1',
      blockId: 'b2',
      userId: 'user-c',
      userName: 'Charlie',
      clientId: 303,
      ttlMs: 5000,
    });
    const releasedOnDisconnect = service.releaseLocksByClient(303);
    assert.equal(releasedOnDisconnect.length, 1);
    assert.equal(service.getLocks('doc-1').length, 0);

    console.log('PASS: blockLock.test.ts (all 6 lock assertions passed)');
  } finally {
    service.destroy();
  }
}

void run();
