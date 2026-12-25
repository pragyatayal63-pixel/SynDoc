import { env } from '../config/env.js';

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    if (env.logLevel === 'silent') return;
    const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[INFO] ${new Date().toISOString()} ${message}${suffix}`);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (env.logLevel === 'silent') return;
    const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
    console.warn(`[WARN] ${new Date().toISOString()} ${message}${suffix}`);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
    console.error(`[ERROR] ${new Date().toISOString()} ${message}${suffix}`);
  },
};
