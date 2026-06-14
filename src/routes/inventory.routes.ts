import { Router } from 'express';
import { getMyInventory } from '../controllers/inventory.controller';
import { verifyToken } from '../middleware/auth.middleware';
const router = Router();

// Định nghĩa route
router.get('/my-parts',verifyToken(['technician']), getMyInventory);

export default router;