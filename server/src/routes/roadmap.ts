import { Router } from 'express';
import { getActiveRoadmap } from '../services/roadmapService.js';

export const roadmapRouter = Router();

roadmapRouter.get('/', async (req, res, next) => {
  try {
    const { dto, etag } = await getActiveRoadmap();

    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    res.json(dto);
  } catch (err) {
    next(err);
  }
});
