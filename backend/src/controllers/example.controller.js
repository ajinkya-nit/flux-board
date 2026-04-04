import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

/**
 * PATTERN: How to use ApiError and asyncHandler together
 * All controllers should follow this pattern for consistency
 */

//* Example 1: Validate input and throw error
export const getUserById = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  //* Validation
  if (!userId) {
    throw new ApiError(400, 'User ID is required', ['userId is missing']);
  }

  //* Database logic would go here
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, 'User not found', [`No user with ID: ${userId}`]);
  }

  //* Success response using ApiResponse
  res.status(200).json(
    new ApiResponse(200, user, 'User retrieved successfully')
  );
});

//* Example 2: Handle multiple validation errors
export const createBoard = asyncHandler(async (req, res, next) => {
  const { title, description } = req.body;
  const errors = [];

  if (!title || title.trim() === '') {
    errors.push('Title is required and cannot be empty');
  }

  if (description && description.length > 500) {
    errors.push('Description must be 500 characters or less');
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Validation failed', errors);
  }

  //* Creator is the authenticated user from Clerk
  const userId = req.auth.userId;

  const newBoard = new Board({
    title,
    description,
    owner: userId
  });

  await newBoard.save();

  res.status(201).json(
    new ApiResponse(201, newBoard, 'Board created successfully')
  );
});

//* Example 3: Handle database errors
export const updateBoard = asyncHandler(async (req, res, next) => {
  const { boardId } = req.params;
  const { title, description } = req.body;

  if (!boardId) {
    throw new ApiError(400, 'Board ID is required');
  }

  try {
    const updatedBoard = await Board.findByIdAndUpdate(
      boardId,
      { title, description },
      { new: true, runValidators: true }
    );

    if (!updatedBoard) {
      throw new ApiError(404, 'Board not found');
    }

    res.status(200).json(
      new ApiResponse(200, updatedBoard, 'Board updated successfully')
    );
  } catch (error) {
    //* If it's a validation error from Mongoose, format it nicely
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      throw new ApiError(400, 'Validation failed', messages);
    }
    throw error; //* Re-throw if it's another type of error
  }
});

//* Example 4: Authorization check
export const deleteBoard = asyncHandler(async (req, res, next) => {
  const { boardId } = req.params;
  const userId = req.auth.userId;

  if (!boardId) {
    throw new ApiError(400, 'Board ID is required');
  }

  const board = await Board.findById(boardId);

  if (!board) {
    throw new ApiError(404, 'Board not found');
  }

  //* Check if user is the owner
  if (board.owner.toString() !== userId) {
    throw new ApiError(403, 'Unauthorized', ['Only board owner can delete']);
  }

  await Board.findByIdAndDelete(boardId);

  res.status(200).json(
    new ApiResponse(200, {}, 'Board deleted successfully')
  );
});

/**
 * KEY PATTERNS:
 * 1. Wrap all controller functions with asyncHandler()
 * 2. Use throw new ApiError(statusCode, message, errors) for any errors
 * 3. asyncHandler catches thrown errors and passes to global error middleware
 * 4. Return success responses using new ApiResponse()
 * 5. Validation errors should be caught before database queries
 * 6. Always check authorization for sensitive operations
 */
