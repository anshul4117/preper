import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { computeUserDashboard } from '../services/dashboardService.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const dashboard = await computeUserDashboard(req.user!.userId);
    res.json(dashboard);
  } catch (err) {
    next(err);
  }
});
