import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { seedInitialDocuments } from './services/documentService.js';
import { lockService } from './services/lockService.js';
import { logger } from './utils/logger.js';
import { startCollaborationServer } from './websocket/collaborationServer.js';
async function bootstrap() {
    await connectDatabase();
    await seedInitialDocuments();
    const app = createApp();
    const httpServer = app.listen(env.port, () => {
        logger.info(`REST API server listening on http://localhost:${env.port}`);
    });
    const wss = await startCollaborationServer(env.wsPort);
    const shutdown = async (signal) => {
        logger.info(`Received ${signal}, shutting down gracefully`);
        lockService.destroy();
        wss.close();
        httpServer.close();
        await disconnectDatabase();
        process.exit(0);
    };
    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
}
bootstrap().catch((err) => {
    logger.error('Fatal startup error', {
        error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
});
