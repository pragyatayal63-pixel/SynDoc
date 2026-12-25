import type { NextFunction, Request, Response } from 'express';
import { lockService } from '../services/lockService.js';
import { lockRequestSchema } from '../validators/documentValidator.js';

function getParam(req: Request, key: string): string {
  const raw = req.params[key];
  return Array.isArray(raw) ? raw[0] : raw;
}

export function getDocumentLocks(req: Request, res: Response): void {
  const docId = getParam(req, 'id');
  const locks = lockService.getLocks(docId);
  res.status(200).json({ docId, locks });
}

export function acquireDocumentBlockLock(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const docId = getParam(req, 'id');
    const parsed = lockRequestSchema.parse(req.body);
    const result = lockService.acquireLock({
      docId,
      blockId: parsed.blockId,
      userId: parsed.userId,
      userName: parsed.userName,
      clientId: parsed.clientId,
    });

    if (!result.acquired) {
      res.status(409).json({
        acquired: false,
        reason: result.reason,
        lock: result.lock,
      });
      return;
    }

    res.status(200).json({
      acquired: true,
      lock: result.lock,
    });
  } catch (err) {
    next(err);
  }
}

export function releaseDocumentBlockLock(req: Request, res: Response): void {
  const docId = getParam(req, 'id');
  const blockId = getParam(req, 'blockId');
  const userId =
    typeof req.query.userId === 'string' ? req.query.userId : undefined;

  const released = lockService.releaseLock(docId, blockId, userId);
  res.status(200).json({ released, docId, blockId });
}
