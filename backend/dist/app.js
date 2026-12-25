import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { documentRoutes } from './routes/documentRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';
export function createApp() {
    const app = express();
    app.use(cors({
        origin: env.corsOrigin.split(',').map((item) => item.trim()),
        credentials: true,
    }));
    app.use(express.json({ limit: '2mb' }));
    app.use('/api/health', healthRoutes);
    app.use('/api/documents', documentRoutes);
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
}
