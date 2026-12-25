import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  port: number;
  wsPort: number;
  mongodbUri: string;
  mongodbInMemory: boolean;
  corsOrigin: string;
  lockTtlMs: number;
  logLevel: string;
}

export const env: EnvConfig = {
  port: Number(process.env.PORT ?? 5000),
  wsPort: Number(process.env.WS_PORT ?? 1234),
  mongodbUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/syncdoc',
  mongodbInMemory: process.env.MONGODB_IN_MEMORY === 'true',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  lockTtlMs: Number(process.env.LOCK_TTL_MS ?? 30_000),
  logLevel: process.env.LOG_LEVEL ?? 'info',
};
