import express from 'express';
import {
    createUser,
    getCurrentUser,
    getUserById,
    searchUsers,
    updateUser,
    deleteUser
} from '../controllers/user.controller.js';

const router = express.Router();

// User routes
router.post('/', createUser);
router.get('/me', getCurrentUser);
router.get('/search', searchUsers);
router.get('/:userId', getUserById);
router.put('/:userId', updateUser);
router.delete('/:userId', deleteUser);

export default router;
