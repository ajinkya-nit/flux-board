import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { CollaborationSession } from '../models/collaborationSession.model.js';

export const getActiveSessions = asyncHandler(async (req, res) => {
    const { boardId } = req.params;

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    const sessions = await CollaborationSession.find({ boardId, isActive: true });

    res.status(200).json(
        new ApiResponse(200, sessions, 'Active sessions retrieved successfully')
    );
});

export const endSession = asyncHandler(async (req, res) => {
    const { sessionId } = req.params;

    if (!sessionId) {
        throw new ApiError(400, 'Session ID is required');
    }

    const session = await CollaborationSession.findByIdAndUpdate(
        sessionId,
        { isActive: false },
        { new: true }
    );

    if (!session) {
        throw new ApiError(404, 'Session not found');
    }

    res.status(200).json(
        new ApiResponse(200, session, 'Session ended successfully')
    );
});
