import { Router } from 'express';
import { isDatabaseConnected } from '../config/database.js';
import { getActiveRoomCount } from '../websocket/collaborationServer.js';
const router = Router();
router.get('/', (_req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'syncdoc-backend',
        database: isDatabaseConnected() ? 'connected' : 'disconnected',
        activeRooms: getActiveRoomCount(),
        timestamp: new Date().toISOString(),
    });
});
export const healthRoutes = router;
