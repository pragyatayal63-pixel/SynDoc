import { Router } from 'express';
import * as collaborationController from '../controllers/collaborationController.js';
import * as documentController from '../controllers/documentController.js';

const router = Router();

router.post('/import-markdown', documentController.importMarkdown);

router.get('/', documentController.getAllDocuments);
router.post('/', documentController.createDocument);
router.get('/:id', documentController.getDocumentById);
router.patch('/:id', documentController.updateDocumentMetadata);
router.delete('/:id', documentController.deleteDocument);

router.get('/:id/content', documentController.getDocumentContent);
router.put('/:id/content', documentController.saveDocumentContent);

router.get('/:id/locks', collaborationController.getDocumentLocks);
router.post('/:id/locks', collaborationController.acquireDocumentBlockLock);
router.delete(
  '/:id/locks/:blockId',
  collaborationController.releaseDocumentBlockLock,
);

export const documentRoutes = router;
