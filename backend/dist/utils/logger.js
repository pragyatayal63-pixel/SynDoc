import { env } from '../config/env.js';
export const logger = {
    info(message, meta) {
        if (env.logLevel === 'silent')
            return;
        const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
        console.log(`[INFO] ${new Date().toISOString()} ${message}${suffix}`);
    },
    warn(message, meta) {
        if (env.logLevel === 'silent')
            return;
        const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
        console.warn(`[WARN] ${new Date().toISOString()} ${message}${suffix}`);
    },
    error(message, meta) {
        const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
        console.error(`[ERROR] ${new Date().toISOString()} ${message}${suffix}`);
    },
};
