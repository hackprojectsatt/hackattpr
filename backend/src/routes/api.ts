import { Router } from 'express';
import { analyzeProfileHandler, generateRoadmapHandler } from '../controllers/aiController.ts';
import { placesSearchHandler } from '../controllers/placesController.ts';
import {
  adminStatusHandler,
  healthCheckHandler,
  verifySessionHandler,
} from '../controllers/platformController.ts';
import { searchResearchHandler } from '../controllers/researchController.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';

export const apiRouter = Router();

apiRouter.get('/health', healthCheckHandler);
apiRouter.post('/auth/verify', requireAuth, verifySessionHandler);

apiRouter.post('/ai/analyze-profile', requireAuth, analyzeProfileHandler);
apiRouter.post('/ai/generate-roadmap', requireAuth, generateRoadmapHandler);

apiRouter.post('/research/search', requireAuth, searchResearchHandler);
apiRouter.post('/places/search', requireAuth, placesSearchHandler);

apiRouter.get('/admin/status', requireAuth, requireAdmin, adminStatusHandler);
