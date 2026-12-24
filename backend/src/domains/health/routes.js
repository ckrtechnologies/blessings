import { Router } from 'express';
import * as c from './controller.js';

const router = Router();
router.get('/', c.check);

export default router;
