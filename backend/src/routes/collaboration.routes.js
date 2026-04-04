import express from 'express';
import { getActiveSessions, endSession } from '../controllers/collaboration.controller.js';

const router = express.Router();

// Get active collaboration sessions for a board
router.get('/:boardId/sessions', getActiveSessions);

// End a collaboration session
router.put('/:sessionId/end', endSession);

export default router;
