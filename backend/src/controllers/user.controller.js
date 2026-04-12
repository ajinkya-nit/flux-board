import { User } from '../models/user.model.js';
import { clerkClient } from '@clerk/express';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import { getAuthContext, requireClerkId } from '../utils/auth.js';

const pickFirstNonEmpty = (...values) => {
    for (const value of values) {
        if (typeof value === 'string' && value.trim() !== '') {
            return value.trim();
        }
    }
    return '';
};

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractProfileFromSessionClaims = (sessionClaims = {}) => {
    const fullNameFromParts = [sessionClaims?.given_name, sessionClaims?.family_name]
        .filter(Boolean)
        .join(' ')
        .trim();

    return {
        email: pickFirstNonEmpty(
            sessionClaims?.email,
            sessionClaims?.email_address,
            sessionClaims?.primary_email_address
        ),
        fullName: pickFirstNonEmpty(
            sessionClaims?.name,
            sessionClaims?.full_name,
            fullNameFromParts,
            sessionClaims?.preferred_username
        ),
        avatar: pickFirstNonEmpty(
            sessionClaims?.picture,
            sessionClaims?.image_url,
            sessionClaims?.avatar_url
        )
    };
};

const getProfileFromClerk = async (clerkId) => {
    try {
        const clerkUser = await clerkClient.users.getUser(clerkId);

        const primaryEmail = clerkUser?.emailAddresses?.find(
            (emailAddress) => emailAddress.id === clerkUser.primaryEmailAddressId
        )?.emailAddress;

        const fallbackEmail = clerkUser?.emailAddresses?.[0]?.emailAddress || '';
        const nameFromParts = [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ').trim();

        return {
            email: pickFirstNonEmpty(primaryEmail, fallbackEmail),
            fullName: pickFirstNonEmpty(nameFromParts, clerkUser?.fullName, clerkUser?.username),
            avatar: pickFirstNonEmpty(clerkUser?.imageUrl)
        };
    } catch {
        return { email: '', fullName: '', avatar: '' };
    }
};

export const createUser = asyncHandler(async (req, res) => {
    const { email, fullName } = req.body;
    const clerkId = requireClerkId(req);
    const { sessionClaims } = getAuthContext(req);
    const avatar = sessionClaims?.picture || '';
    const isDevBypassRequest =
        process.env.NODE_ENV === 'development' &&
        process.env.ALLOW_DEV_AUTH_BYPASS === 'true' &&
        !!req.header('x-dev-clerk-id');

    if ([fullName, email].some(check => check?.trim() === "")) {
        throw new ApiError(400, "All fields are required.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedFullName = fullName.trim();

    const existingUserByClerkId = await User.findOne({ clerkId }).select('_id clerkId email fullName');
    if (existingUserByClerkId) {
        const devBypassHint = isDevBypassRequest
            ? ' Dev Auth hint: use a different x-dev-clerk-id to create a different user.'
            : '';
        throw new ApiError(409, `User already exists for this auth identity.${devBypassHint}`);
    }

    const existingUserByEmail = await User.findOne({ email: normalizedEmail }).select('_id clerkId email');
    if (existingUserByEmail) {
        throw new ApiError(409, 'Email is already in use by another user.');
    }

    const createdUser = await User.create({
        clerkId,
        email: normalizedEmail,
        fullName: normalizedFullName,
        avatar
    });

    res.status(201).json(
        new ApiResponse(201, createdUser, 'User created successfully')
    );
});

export const getCurrentUser = asyncHandler(async (req, res) => {
    const clerkId = requireClerkId(req);
    const { sessionClaims } = getAuthContext(req);
    const fallbackEmail = `${clerkId}@users.flux-board.local`;
    const fallbackName = 'Flux Board User';

    let user = await User.findOne({ clerkId });

    const claimsProfile = extractProfileFromSessionClaims(sessionClaims);
    const shouldFetchFromClerk =
        !claimsProfile.email ||
        !claimsProfile.fullName ||
        !claimsProfile.avatar ||
        !user ||
        !user.email ||
        user.email === fallbackEmail ||
        !user.fullName ||
        user.fullName === fallbackName;

    const clerkProfile = shouldFetchFromClerk
        ? await getProfileFromClerk(clerkId)
        : { email: '', fullName: '', avatar: '' };

    const normalizedEmail = pickFirstNonEmpty(clerkProfile.email, claimsProfile.email, fallbackEmail);
    const normalizedName = pickFirstNonEmpty(clerkProfile.fullName, claimsProfile.fullName, fallbackName);
    const normalizedAvatar = pickFirstNonEmpty(clerkProfile.avatar, claimsProfile.avatar);

    if (!user) {
        user = await User.create({
            clerkId,
            email: normalizedEmail,
            fullName: normalizedName,
            avatar: normalizedAvatar
        });
    } else {
        const updates = {};

        if ((!user.email || user.email === fallbackEmail) && normalizedEmail) {
            updates.email = normalizedEmail;
        }
        if ((!user.fullName || user.fullName === fallbackName) && normalizedName) {
            updates.fullName = normalizedName;
        }
        if (!user.avatar && normalizedAvatar) {
            updates.avatar = normalizedAvatar;
        }

        if (Object.keys(updates).length > 0) {
            user = await User.findByIdAndUpdate(user._id, updates, { new: true, runValidators: true });
        }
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

    const normalizedSearchTerm = escapeRegex(searchTerm.trim());

    const users = await User.find({
        fullName: { $regex: normalizedSearchTerm, $options: 'i' }
    }).select('_id fullName avatar collaborationId').limit(20);

    res.status(200).json(
        new ApiResponse(200, users, 'Users retrieved successfully')
    );
});

export const updateUser = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const { fullName, avatar } = req.body;
    const clerkId = requireClerkId(req);

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    const targetUser = await User.findById(userId).select('clerkId');
    if (!targetUser) {
        throw new ApiError(404, 'User not found');
    }

    if (targetUser.clerkId !== clerkId) {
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
    const clerkId = requireClerkId(req);

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    const targetUser = await User.findById(userId).select('clerkId');
    if (!targetUser) {
        throw new ApiError(404, 'User not found');
    }

    if (targetUser.clerkId !== clerkId) {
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

