import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { Board } from '../models/board.model.js';
import { User } from '../models/user.model.js';
import { v2 as cloudinary } from 'cloudinary';
import { requireClerkId } from '../utils/auth.js';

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
        owner: user._id
    });

    user.boards.push(board._id);
    await user.save();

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
    const { title } = req.body;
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
        throw new ApiError(403, 'Only owner can update board');
    }

    if (title && title.trim() !== '') {
        board.title = title.trim();
    }

    await board.save();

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

    await Board.findByIdAndDelete(boardId);

    user.boards = user.boards.filter(id => id.toString() !== boardId);
    await user.save();

    res.status(200).json(
        new ApiResponse(200, {}, 'Board deleted successfully')
    );
});

export const addCollaborator = asyncHandler(async (req, res) => {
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
        throw new ApiError(403, 'Only owner can add collaborators');
    }

    const exists = board.collaborators.some(c => c.userId.toString() === collaboratorId);
    if (exists) {
        throw new ApiError(409, 'User is already a collaborator');
    }

    board.collaborators.push({ userId: collaboratorId, role: 'editor' });
    await board.save();

    const collaborator = await User.findById(collaboratorId);
    collaborator.sharedBoards.push(board._id);
    await collaborator.save();

    res.status(200).json(
        new ApiResponse(200, board, 'Collaborator added successfully')
    );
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

    board.collaborators = board.collaborators.filter(c => c.userId.toString() !== collaboratorId);
    await board.save();

    const collaborator = await User.findById(collaboratorId);
    collaborator.sharedBoards = collaborator.sharedBoards.filter(id => id.toString() !== boardId);
    await collaborator.save();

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
    const isCollaborator = board.collaborators.some(c => c.userId.toString() === user._id.toString());

    if (!isOwner && !isCollaborator) {
        throw new ApiError(403, 'Not authorized to update thumbnail');
    }

    // Check if file is provided or use base64 from body
    let uploadSource = req.body?.thumbnail;
    if (req.file) {
        uploadSource = req.file.buffer;
    }

    if (!uploadSource) {
        throw new ApiError(400, 'Thumbnail file or base64 data is required');
    }

    const result = await cloudinary.uploader.upload(uploadSource, {
        folder: 'flux-board/thumbnails',
        width: 400,
        height: 300,
        crop: 'fill',
        quality: 'auto',
        resource_type: 'auto'
    });

    board.thumbnail = result.secure_url;
    await board.save();

    res.status(200).json(
        new ApiResponse(200, board, 'Thumbnail updated successfully')
    );
});
