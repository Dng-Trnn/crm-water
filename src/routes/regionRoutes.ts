import { Router } from 'express';
import { getAllRegions, createRegion,updateRegion, deleteRegion } from '../controllers/RegionController';
import { verifyToken } from '../middleware/auth.middleware';
const router = Router();

router.get('/', verifyToken(['admin']), getAllRegions);
router.post('/',verifyToken(['admin']), createRegion);
router.put('/:id', updateRegion);
router.delete('/:id', verifyToken(['admin']),deleteRegion);
export default router;