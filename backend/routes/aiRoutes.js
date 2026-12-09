import express from 'express';
import { askGeneralAI } from '../controllers/aiController.js';
import { protect, requirePermission } from '../middleware/authMiddleware.js';

const aiRouter = express.Router();

aiRouter.use(protect);

aiRouter.post('/', requirePermission('ai:use'), askGeneralAI);
aiRouter.post('/ask', requirePermission('ai:use'), askGeneralAI);

export default aiRouter;
