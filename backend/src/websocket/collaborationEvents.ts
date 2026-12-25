export const WS_MESSAGE_SYNC = 0;
export const WS_MESSAGE_AWARENESS = 1;

export type LockEventType =
  | 'lock:acquire'
  | 'lock:release'
  | 'lock:list'
  | 'lock:acquired'
  | 'lock:released'
  | 'lock:expired'
  | 'lock:rejected'
  | 'lock:state';

export interface IncomingLockMessage {
  type: 'lock:acquire' | 'lock:release' | 'lock:list';
  blockId?: string;
  userId?: string;
  userName?: string;
  clientId?: number;
}
