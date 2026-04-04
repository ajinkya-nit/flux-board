import { User } from '../models/user.model.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

export const createUser = asyncHandler(async (req, res) => {
    const { email, fullName } = req.body;
    const clerkId = req.auth.userId;
    const avatar = req.auth.sessionClaims?.picture || '';

    if ([fullName, email].some(check => check?.trim() === "")) {
        throw new ApiError(400, "All fields are required.");
    }

    const existingUser = await User.findOne({ clerkId });
    if (existingUser) {
        throw new ApiError(409, 'User already exists');
    }

    const createdUser = await User.create({
        clerkId,
        email,
        fullName,
        avatar
    });

    res.status(201).json(
        new ApiResponse(201, createdUser, 'User created successfully')
    );
});

export const getCurrentUser = asyncHandler(async (req, res) => {
    const clerkId = req.auth.userId;

    let user = await User.findOne({ clerkId });

    if (!user) {
        user = await User.create({
            clerkId,
            email: req.auth.sessionClaims?.email || '',  //* This ensures to not call the database again if email is inside session claims
            fullName: req.auth.sessionClaims?.name || '',
            avatar: req.auth.sessionClaims?.picture || ''
        });
    }

    res.status(200).json(
        new ApiResponse(200, user, 'User retrieved successfully')
    );
});

export const getUserById = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    res.status(200).json(
        new ApiResponse(200, user, 'User retrieved successfully')
    );
});

export const searchUsers = asyncHandler(async (req, res) => {
    const searchTerm = req.query.search;

    if (!searchTerm || searchTerm.trim() === "") {
        throw new ApiError(400, "Search term is required");
    }

    const users = await User.find({
        fullName: { $regex: searchTerm, $options: 'i' }
    }).select('_id fullName avatar collaborationId').limit(20);

    res.status(200).json(
        new ApiResponse(200, users, 'Users retrieved successfully')
    );
});

export const updateUser = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { fullName, avatar } = req.body;

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    if (userId !== req.auth.userId) {
        throw new ApiError(403, 'Unauthorized to update this profile');
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { fullName, avatar },
        { new: true, runValidators: true }
    );

    if (!updatedUser) {
        throw new ApiError(404, 'User not found');
    }

    res.status(200).json(
        new ApiResponse(200, updatedUser, 'User updated successfully')
    );
});

export const deleteUser = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    if (userId !== req.auth.userId) {
        throw new ApiError(403, 'Unauthorized to delete this profile');
    }

    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
        throw new ApiError(404, 'User not found');
    }

    res.status(200).json(
        new ApiResponse(200, null, 'User deleted successfully')
    );
});

