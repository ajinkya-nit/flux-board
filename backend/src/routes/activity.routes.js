import express from 'express';
import { getBoardActivity, logActivity } from '../controllers/activity.controller.js';

const router = express.Router();

// Get board activity history
router.get('/:boardId', getBoardActivity);

// Log new activity
router.post('/', logActivity);

export default router;
