import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { Board } from '../models/board.model.js';
import { User } from '../models/user.model.js';
import { Activity } from '../models/activity.model.js';
import { CollaborationRequest } from '../models/collaborationRequest.model.js';
import { v2 as cloudinary } from 'cloudinary';
import { requireClerkId } from '../utils/auth.js';
import mongoose from 'mongoose';

const getCloudinaryPublicIdFromUrl = (url = '') => {
    if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
        return null;
    }

    try {
        const parsed = new URL(url);
        const uploadIndex = parsed.pathname.indexOf('/upload/');
        if (uploadIndex === -1) return null;

        const afterUpload = parsed.pathname.slice(uploadIndex + '/upload/'.length);
        const segments = afterUpload.split('/').filter(Boolean);
        const versionIndex = segments.findIndex((segment) => /^v\d+$/.test(segment));

        const assetSegments = versionIndex >= 0
            ? segments.slice(versionIndex + 1)
            : segments;

        if (assetSegments.length === 0) return null;

        const assetPath = assetSegments.join('/').replace(/\.[a-zA-Z0-9]+$/, '');
        return assetPath || null;
    } catch {
        return null;
    }
};

const getBoardThumbnailPublicId = (boardId) => `flux-board/thumbnails/${boardId}`;

const deleteCloudinaryAsset = async (publicId) => {
    if (!publicId) return;

    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: 'image',
            type: 'upload',
            invalidate: true,
        });
    } catch (error) {
        console.warn(`Failed to delete old Cloudinary asset (${publicId}):`, error.message);
    }
};

const resolveCollaboratorUser = async (collaboratorId) => {
    if (!collaboratorId || typeof collaboratorId !== 'string') {
        return null;
    }

    const normalizedCollaboratorId = collaboratorId.trim();
    if (!normalizedCollaboratorId) {
        return null;
    }

    if (mongoose.Types.ObjectId.isValid(normalizedCollaboratorId)) {
        const userByObjectId = await User.findById(normalizedCollaboratorId);
        if (userByObjectId) {
            return userByObjectId;
        }
    }

    return User.findOne({ collaborationId: normalizedCollaboratorId });
};

const toPlainObject = (value) => JSON.parse(JSON.stringify(value));

const buildEntityMap = (items = []) => {
    const map = new Map();
    items.forEach((item) => {
        const key = item?.id || item?._id;
        if (key) {
            map.set(String(key), item);
        }
    });
    return map;
};

const diffEntitiesById = (beforeItems = [], afterItems = []) => {
    const beforeMap = buildEntityMap(beforeItems);
    const afterMap = buildEntityMap(afterItems);

    const added = [];
    const removed = [];
    const updated = [];

    afterMap.forEach((afterItem, id) => {
        const beforeItem = beforeMap.get(id);
        if (!beforeItem) {
            added.push(afterItem);
            return;
        }

        if (JSON.stringify(beforeItem) !== JSON.stringify(afterItem)) {
            updated.push({ before: beforeItem, after: afterItem });
        }
    });

    beforeMap.forEach((beforeItem, id) => {
        if (!afterMap.has(id)) {
            removed.push(beforeItem);
        }
    });

    return { added, removed, updated };
};

const createActivityLogs = async ({ boardId, user, entries = [] }) => {
    if (!boardId || !user?._id || entries.length === 0) {
        return;
    }

    const docs = entries.map((entry) => ({
        boardId,
        userId: user._id,
        fullName: user.fullName || 'Unknown User',
        action: entry.action,
        changes: {
            before: entry.before ?? null,
            after: entry.after ?? null,
        },
    }));

    try {
        await Activity.insertMany(docs);
    } catch (error) {
        console.warn('Activity logging failed:', error.message);
    }
};

export const createBoard = asyncHandler(async (req, res) => {
    const { title } = req.body;
    const clerkId = requireClerkId(req);

    if (!title || title.trim() === '') {
        throw new ApiError(400, 'Board title is required');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const board = await Board.create({
        title: title.trim(),
        nodes: req.body.nodes ?? [],
        edges: req.body.edges ?? [],
        owner: user._id
    });

    user.boards.push(board._id);
    await user.save();

    await createActivityLogs({
        boardId: board._id,
        user,
        entries: [
            {
                action: 'created_board',
                before: null,
                after: {
                    boardId: board._id,
                    title: board.title,
                },
            },
        ],
    });

    res.status(201).json(
        new ApiResponse(201, board, 'Board created successfully')
    );
});

export const getBoard = asyncHandler(async (req, res) => {
    const { boardId } = req.params;
    const clerkId = requireClerkId(req);

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    const board = await Board.findById(boardId).populate('owner', 'fullName avatar');
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    const isOwner = board.owner._id.toString() === user._id.toString();
    const isCollaborator = board.collaborators.some(c => c.userId.toString() === user._id.toString());

    if (!isOwner && !isCollaborator) {
        throw new ApiError(403, 'Not authorized to access this board');
    }

    res.status(200).json(
        new ApiResponse(200, board, 'Board retrieved successfully')
    );
});

export const getUserBoards = asyncHandler(async (req, res) => {
    const clerkId = requireClerkId(req);

    const user = await User.findOne({ clerkId }).populate('boards sharedBoards');
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const allBoards = [...user.boards, ...user.sharedBoards];

    res.status(200).json(
        new ApiResponse(200, allBoards, 'Boards retrieved successfully')
    );
});

export const updateBoard = asyncHandler(async (req, res) => {
    const { boardId } = req.params;
    const { title, nodes, edges } = req.body;
    const clerkId = requireClerkId(req);

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    const board = await Board.findById(boardId);
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const isOwner = board.owner.toString() === user._id.toString();
    const collaboratorEntry = board.collaborators.find(
        (collaborator) => collaborator.userId?.toString() === user._id.toString()
    );
    const canCollaboratorEdit = collaboratorEntry && collaboratorEntry.role !== 'viewer';

    if (!isOwner && !canCollaboratorEdit) {
        throw new ApiError(403, 'Only owner or editor collaborators can update board');
    }

    const previousNodes = Array.isArray(board.nodes) ? toPlainObject(board.nodes) : [];
    const previousEdges = Array.isArray(board.edges) ? toPlainObject(board.edges) : [];
    const activityEntries = [];

    if (title && title.trim() !== '') {
        board.title = title.trim();
    }

    if (nodes !== undefined) {
        if (!Array.isArray(nodes)) {
            throw new ApiError(400, 'nodes must be an array');
        }
        board.nodes = nodes;
    }

    if (edges !== undefined) {
        if (!Array.isArray(edges)) {
            throw new ApiError(400, 'edges must be an array');
        }
        board.edges = edges;
    }

    await board.save();

    if (nodes !== undefined) {
        const nodeDiff = diffEntitiesById(previousNodes, board.nodes || []);
        if (nodeDiff.added.length > 0) {
            activityEntries.push({ action: 'added_node', before: null, after: nodeDiff.added });
        }
        if (nodeDiff.removed.length > 0) {
            activityEntries.push({ action: 'deleted_node', before: nodeDiff.removed, after: null });
        }
        if (nodeDiff.updated.length > 0) {
            activityEntries.push({ action: 'updated_node', before: nodeDiff.updated.map((item) => item.before), after: nodeDiff.updated.map((item) => item.after) });
        }
    }

    if (edges !== undefined) {
        const edgeDiff = diffEntitiesById(previousEdges, board.edges || []);
        if (edgeDiff.added.length > 0) {
            activityEntries.push({ action: 'added_edge', before: null, after: edgeDiff.added });
        }
        if (edgeDiff.removed.length > 0) {
            activityEntries.push({ action: 'deleted_edge', before: edgeDiff.removed, after: null });
        }
    }

    await createActivityLogs({
        boardId: board._id,
        user,
        entries: activityEntries,
    });

    res.status(200).json(
        new ApiResponse(200, board, 'Board updated successfully')
    );
});

export const deleteBoard = asyncHandler(async (req, res) => {
    const { boardId } = req.params;
    const clerkId = requireClerkId(req);

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    const board = await Board.findById(boardId);
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    if (board.owner.toString() !== user._id.toString()) {
        throw new ApiError(403, 'Only owner can delete board');
    }

    const existingThumbnailPublicId = board.thumbnailPublicId || getCloudinaryPublicIdFromUrl(board.thumbnail);
    const deterministicThumbnailPublicId = getBoardThumbnailPublicId(boardId);

    await Board.findByIdAndDelete(boardId);

    if (existingThumbnailPublicId) {
        await deleteCloudinaryAsset(existingThumbnailPublicId);
    }

    if (deterministicThumbnailPublicId !== existingThumbnailPublicId) {
        await deleteCloudinaryAsset(deterministicThumbnailPublicId);
    }

    user.boards = user.boards.filter(id => id.toString() !== boardId);
    await user.save();

    res.status(200).json(
        new ApiResponse(200, {}, 'Board deleted successfully')
    );
});

export const addCollaborator = asyncHandler(async (req, res) => {
    const { boardId, collaboratorId, role = 'editor' } = req.body;
    const clerkId = requireClerkId(req);

    if (!boardId || !collaboratorId) {
        throw new ApiError(400, 'Board ID and collaborator ID are required');
    }

    const board = await Board.findById(boardId);
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    if (board.owner.toString() !== user._id.toString()) {
        throw new ApiError(403, 'Only owner can send collaboration requests');
    }

    const collaborator = await resolveCollaboratorUser(collaboratorId);
    if (!collaborator) {
        throw new ApiError(404, 'Collaborator user not found');
    }

    if (collaborator._id.toString() === user._id.toString()) {
        throw new ApiError(400, 'Owner is already a collaborator of this board');
    }

    const collaboratorObjectId = collaborator._id.toString();
    const exists = board.collaborators.some(c => c.userId.toString() === collaboratorObjectId);
    if (exists) {
        throw new ApiError(409, 'User is already a collaborator');
    }

    // Check if a pending request already exists
    const existingRequest = await CollaborationRequest.findOne({
        boardId: board._id,
        receiverId: collaborator._id,
        status: 'pending'
    });
    
    if (existingRequest) {
        throw new ApiError(409, 'A pending collaboration request has already been sent to this user');
    }

    // Create a new request instead of adding them immediately
    await CollaborationRequest.create({
        boardId: board._id,
        senderId: user._id,
        receiverId: collaborator._id,
        status: 'pending',
        role: role
    });

    res.status(200).json(
        new ApiResponse(200, {}, 'Invite request sent successfully')
    );
});

export const getPendingRequests = asyncHandler(async (req, res) => {
    const clerkId = requireClerkId(req);
    const user = await User.findOne({ clerkId });
    if (!user) throw new ApiError(404, 'User not found');

    const requests = await CollaborationRequest.find({
        receiverId: user._id,
        status: 'pending'
    })
    .populate('senderId', 'fullName avatar')
    .populate('boardId', 'title')
    .sort({ createdAt: -1 });

    res.status(200).json(
        new ApiResponse(200, requests, 'Pending requests fetched successfully')
    );
});

export const respondToRequest = asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const { accept } = req.body;
    const clerkId = requireClerkId(req);

    const user = await User.findOne({ clerkId });
    if (!user) throw new ApiError(404, 'User not found');

    const request = await CollaborationRequest.findById(requestId).populate('boardId senderId');
    if (!request) throw new ApiError(404, 'Request not found');

    if (request.receiverId.toString() !== user._id.toString()) {
        throw new ApiError(403, 'Not authorized to respond to this request');
    }

    if (request.status !== 'pending') {
        throw new ApiError(400, 'Request has already been processed');
    }

    if (!accept) {
        request.status = 'rejected';
        await request.save();
        return res.status(200).json(new ApiResponse(200, {}, 'Request rejected'));
    }

    // Accept the request
    const board = await Board.findById(request.boardId._id);
    if (!board) throw new ApiError(404, 'Board no longer exists');

    const collaboratorObjectId = user._id.toString();
    const exists = board.collaborators.some(c => c.userId.toString() === collaboratorObjectId);
    
    if (!exists) {
        board.collaborators.push({ userId: user._id, role: request.role || 'editor' });
        await board.save();
    }

    if (!user.sharedBoards.some(id => id.toString() === board._id.toString())) {
        user.sharedBoards.push(board._id);
        await user.save();
    }

    request.status = 'accepted';
    await request.save();

    await createActivityLogs({
        boardId: board._id,
        user: request.senderId,
        entries: [
            {
                action: 'invited_collaborator',
                before: null,
                after: {
                    collaboratorId: user._id,
                    collaboratorName: user.fullName,
                },
            },
        ],
    });

    res.status(200).json(new ApiResponse(200, board, 'Request accepted'));
});


export const removeCollaborator = asyncHandler(async (req, res) => {
    const { boardId, collaboratorId } = req.body;
    const clerkId = requireClerkId(req);

    if (!boardId || !collaboratorId) {
        throw new ApiError(400, 'Board ID and collaborator ID are required');
    }

    const board = await Board.findById(boardId);
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    if (board.owner.toString() !== user._id.toString()) {
        throw new ApiError(403, 'Only owner can remove collaborators');
    }

    const collaborator = await resolveCollaboratorUser(collaboratorId);
    if (!collaborator) {
        throw new ApiError(404, 'Collaborator user not found');
    }

    const collaboratorObjectId = collaborator._id.toString();
    board.collaborators = board.collaborators.filter(c => c.userId.toString() !== collaboratorObjectId);
    await board.save();

    collaborator.sharedBoards = collaborator.sharedBoards.filter(id => id.toString() !== boardId);
    await collaborator.save();

    await createActivityLogs({
        boardId: board._id,
        user,
        entries: [
            {
                action: 'removed_collaborator',
                before: {
                    collaboratorId: collaborator._id,
                    collaboratorName: collaborator.fullName,
                },
                after: null,
            },
        ],
    });

    res.status(200).json(
        new ApiResponse(200, board, 'Collaborator removed successfully')
    );
});

export const getBoardByCollaborationId = asyncHandler(async (req, res) => {
    const { collaborationId } = req.params;

    if (!collaborationId) {
        throw new ApiError(400, 'Collaboration ID is required');
    }

    const user = await User.findOne({ collaborationId }).populate('boards');
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    res.status(200).json(
        new ApiResponse(200, user.boards, 'User boards retrieved successfully')
    );
});

export const updateBoardThumbnail = asyncHandler(async (req, res) => {
    const { boardId } = req.params;
    const { thumbnail } = req.body;
    const clerkId = requireClerkId(req);

    if (!boardId) {
        throw new ApiError(400, 'Board ID is required');
    }

    if (!thumbnail) {
        throw new ApiError(400, 'Thumbnail data is required');
    }

    const board = await Board.findById(boardId);
    if (!board) {
        throw new ApiError(404, 'Board not found');
    }

    const user = await User.findOne({ clerkId });
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const isOwner = board.owner.toString() === user._id.toString();
    const collaboratorEntry = board.collaborators.find(
        (collaborator) => collaborator.userId?.toString() === user._id.toString()
    );
    const canCollaboratorEdit = collaboratorEntry && collaboratorEntry.role !== 'viewer';

    if (!isOwner && !canCollaboratorEdit) {
        throw new ApiError(403, 'Only owner or editor collaborators can update thumbnail');
    }

    const previousThumbnailPublicId = board.thumbnailPublicId || getCloudinaryPublicIdFromUrl(board.thumbnail);
    const targetPublicId = getBoardThumbnailPublicId(boardId);

    try {
        // Check if Cloudinary is configured
        const hasCloudinaryConfig = process.env.CLOUDINARY_CLOUD_NAME && 
                                     process.env.CLOUDINARY_API_KEY && 
                                     process.env.CLOUDINARY_API_SECRET;

        if (!hasCloudinaryConfig) {
            console.warn('Cloudinary not configured. Storing thumbnail as data URL.');
            // Store base64 directly as fallback (not ideal for production)
            board.thumbnail = thumbnail;
            board.thumbnailPublicId = undefined;
        } else {
            const result = await cloudinary.uploader.upload(thumbnail, {
                public_id: targetPublicId,
                overwrite: true,
                invalidate: true,
                width: 400,
                height: 300,
                crop: 'fill',
                quality: 'auto',
                resource_type: 'auto'
            });
            board.thumbnail = result.secure_url;
            board.thumbnailPublicId = result.public_id || targetPublicId;

            if (previousThumbnailPublicId && previousThumbnailPublicId !== targetPublicId) {
                await deleteCloudinaryAsset(previousThumbnailPublicId);
            }
        }

        await board.save();

        res.status(200).json(
            new ApiResponse(200, board, 'Thumbnail updated successfully')
        );
    } catch (uploadError) {
        console.error('Thumbnail upload error:', uploadError.message);
        throw new ApiError(500, 'Failed to upload thumbnail');
    }
});
