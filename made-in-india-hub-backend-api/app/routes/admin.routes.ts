import { Router } from 'express';
import { getAdminDashboardSummary } from '../controllers/adminDashboard.controller';

const router = Router();

// GET /api/admin/dashboard/summary
router.get('/dashboard/summary', getAdminDashboardSummary);

export default router;
