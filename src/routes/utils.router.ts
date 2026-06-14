import { Router } from 'express';
import { getMyLocation } from '../controllers/utilscontroller';

const router = Router();

// GET /api/utils/my-location
router.get('/my-location', getMyLocation);

export default router;