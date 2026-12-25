import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { documentRoutes } from './routes/documentRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((item) => item.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));

  app.get(['/', '/api'], (_req, res) => {
    res.status(200).json({
      service: 'syncdoc-backend',
      status: 'ok',
      endpoints: {
        health: '/api/health',
        documents: '/api/documents',
        documentById: '/api/documents/:id',
        documentContent: '/api/documents/:id/content',
        documentLocks: '/api/documents/:id/locks',
        importMarkdown: '/api/documents/import-markdown',
      },
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/documents', documentRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
