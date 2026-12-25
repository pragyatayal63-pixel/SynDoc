import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

interface MemoryServerLike {
  getUri(): string;
  stop(): Promise<boolean>;
}

let memoryServer: MemoryServerLike | null = null;
let isConnecting = false;

/**
 * Connects to MongoDB once, avoiding duplicate connections.
 * Supports optional in-memory MongoDB when MONGODB_IN_MEMORY=true for local/CI tests.
 */
export async function connectDatabase(options?: {
  inMemory?: boolean;
}): Promise<void> {
  if (mongoose.connection.readyState === 1 || isConnecting) {
    return;
  }

  isConnecting = true;
  try {
    let uri = env.mongodbUri;
    const useInMemory = options?.inMemory ?? env.mongodbInMemory;

    if (useInMemory) {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      logger.info('Started in-memory MongoDB instance for development/testing');
    }

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    logger.info('Connected to MongoDB', {
      host: mongoose.connection.host,
      name: mongoose.connection.name,
    });
  } finally {
    isConnecting = false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  logger.info('Disconnected from MongoDB');
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
