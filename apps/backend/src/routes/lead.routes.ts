import { Router } from 'express';
import { LeadController } from '../controllers/lead.controller';
import { apiKeyAuth } from '../middleware/apiKeyAuth';
import { optionalAuth } from '../middleware/auth.middleware';

export const leadRouter = Router();

// Machine-key gate, then optional user auth for CRM ownership scoping
// (anonymous SSR/script callers keep the legacy unscoped behaviour).
leadRouter.use(apiKeyAuth);
leadRouter.use(optionalAuth);

// ── SSE real-time progress stream (must be before /:id) ──────────────────────
leadRouter.get('/stream', LeadController.streamScanProgress);

// ── Scan endpoint (must be defined before /:id to avoid route collision) ─────
leadRouter.post('/scan', LeadController.runTargetedScan);

// ── Bulk CRM operations (before /:id) ──────────────────────────────────────────
leadRouter.post('/bulk', LeadController.bulk);

// ── Standard CRUD ─────────────────────────────────────────────────────────────
leadRouter.get('/', LeadController.list);
leadRouter.post('/', LeadController.create);
leadRouter.get('/:id', LeadController.getById);
leadRouter.patch('/:id', LeadController.update);
leadRouter.delete('/:id', LeadController.delete);
