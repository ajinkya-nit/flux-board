import express from 'express';
import {
    createBoard,
    getBoard,
    getUserBoards,
    updateBoard,
    deleteBoard,
    addCollaborator,
    removeCollaborator,
    getBoardByCollaborationId,
    updateBoardThumbnail
} from '../controllers/board.controller.js';

const router = express.Router();

// Board routes
router.post('/', createBoard);
router.get('/user/all', getUserBoards);
router.get('/shared/:collaborationId', getBoardByCollaborationId);
router.get('/:boardId', getBoard);
router.put('/:boardId', updateBoard);
router.delete('/:boardId', deleteBoard);
router.put('/:boardId/thumbnail', updateBoardThumbnail);

// Collaborator routes
router.post('/collaborator/add', addCollaborator);
router.post('/collaborator/remove', removeCollaborator);

export default router;
