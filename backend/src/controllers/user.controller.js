import User from '../models/user.model.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

/**
 * POST /api/users
 * Create new user (sync with Clerk after login)
 */
export const createUser = asyncHandler(async (req, res) => {
    // Extract from frontend body
    const { email, fullName } = req.body;

    const clerkId = req.auth.userId;
    const avatar = req.auth.sessionClaims?.picture || '';

    if (
        [fullName, email].some(check => check?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required.")
    }
    
    const existingUser = await User.findOne({ clerkId });
    if (existingUser) {
        throw new ApiError(409, 'User already exists');
    }

    // Create and save
    const createdUser = await User.create({
        clerkId,
        email,
        fullName,
        avatar
    });

    if (!createdUser) {
        throw new ApiError(500, 'Failed to create user');
    }

    res.status(201).json(
        new ApiResponse(201, createdUser, 'User created successfully')
    );
});

/**
 * GET /api/users/me
 * Get current authenticated user profile
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
    // TODO: Get clerkId from req.auth.userId
    const clerkId = req.auth.userId;
    // TODO: Find user by clerkId in DB
    const user = await User.findOne({ clerkId });
    // TODO: If not found, create new user (auto-sync)
    if(!user) {
        createUser(req, res);
        return;
    }
    // TODO: Return user data

    res.status(200).json(
        new ApiResponse(200, user, 'User retrieved successfully')
    );
});

/**
 * GET /api/users/:userId
 * Get specific user profile by ID
 */
export const getUserById = asyncHandler(async (req, res) => {
    // TODO: Get userId from req.params

    // TODO: Find user by _id
    // TODO: Return user data (exclude sensitive fields)
});

/**
 * GET /api/users
 * Search users by username/fullName (for adding collaborators)
 * Query: ?search=term
 */
export const searchUsers = asyncHandler(async (req, res) => {

    const searchTerm = req.query.search;
    if (!searchTerm || searchTerm.trim() === "") {
        throw new ApiError(400, "Search term is required");
    }
    
    const user = await User.find({
        fullName: { $regex: searchTerm, $options: 'i' }
    }).select('_id fullName avatar collaborationId').limit(20); // Limit results to 20
    

    res.status(200).json(
        new ApiResponse(200, user, 'Users retrieved successfully')
    );
});

/**
 * PUT /api/users/:userId
 * Update user profile (only own profile)
 */
export const updateUser = asyncHandler(async (req, res) => {
    // TODO: Get userId from req.params
    // TODO: Check if user owns this profile (userId === req.auth.userId converted to MongoDB format)
    // TODO: If not authorized, throw 403 error
    // TODO: Extract updateable fields: fullName, bio, avatar
    // TODO: Update user and return new data
});

/**
 * DELETE /api/users/:userId
 * Delete user profile (only own profile)
 */
export const deleteUser = asyncHandler(async (req, res) => {
    // TODO: Get userId from req.params
    // TODO: Check authorization
    // TODO: Delete user from DB
    // TODO: Return success message
});

