import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";

const userSchema = new Schema(
  {
    //* Unique ID from Clerk service - used to link our DB with Clerk
    clerkId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true, //* Speed up searches by Clerk ID
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true, //* Remove leading/trailing spaces
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    avatar: {
      type: String, // Clerk avatar URL or custom upload
    },
    collaborationId: {
      type: String,
      unique: true,
      default: () => nanoid(8), // 8-character unique ID for sharing boards
      index: true,
    },
    //* Array of Board IDs that this user owns
    //* When user creates a new board, board ID is added here
    boards: [
      {
        type: Schema.Types.ObjectId,
        ref: "Board",
      },
    ],

    //* Array of Board IDs shared with this user by others
    //* When someone invites user to collaborate, board ID is added here
    sharedBoards: [
      {
        type: Schema.Types.ObjectId,
        ref: "Board",
      },
    ],
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
