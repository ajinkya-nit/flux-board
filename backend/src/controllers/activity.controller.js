import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { Activity } from '../models/activity.model.js';
import { User } from '../models/user.model.js';
import { requireClerkId } from '../utils/auth.js';

export const getBoardActivity = asyncHandler(async (req, res) => {
    const { boardId } = req.params;

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    const activities = await Activity.find({ boardId })
        .sort({ createdAt: -1 })
        .limit(100);

    res.status(200).json(
        new ApiResponse(200, activities, 'Activity retrieved successfully')
    );
});

export const logActivity = asyncHandler(async (req, res) => {
    const { boardId, action, changes, userId: bodyUserId, fullName: bodyFullName } = req.body;
    const clerkId = requireClerkId(req);

    const authUser = await User.findOne({ clerkId }).select('_id fullName');
    const effectiveUserId = authUser?._id || bodyUserId;
    const effectiveFullName = authUser?.fullName || bodyFullName || 'Unknown User';

    if (!boardId || !effectiveUserId || !action) {
        throw new ApiError(400, 'Board ID, User ID, and action are required');
    }

    const activity = await Activity.create({
        boardId,
        userId: effectiveUserId,
        fullName: effectiveFullName,
        action,
        changes
    });

    res.status(201).json(
        new ApiResponse(201, activity, 'Activity logged successfully')
    );
});
