import mongoose, { Schema } from "mongoose";

/**
 * CURSOR SCHEMA (Embedded)
 * Stores the mouse pointer position of a collaborator
 */
const cursorSchema = new Schema(
  {
    x: {
      type: Number,
      required: true,
    },
    y: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

/**
 * COLLABORATION SESSION SCHEMA
 * Tracks who is currently working on a board (real-time collaboration)
 * When user opens a board, a session is created
 * When user closes board or goes inactive, session is deleted
 */
const collaborationSessionSchema = new Schema(
  {
    //* Which board are they working on
    boardId: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true,
    },

    //* Who is currently viewing/editing
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    //* Socket.io connection ID
    //* Used to send real-time messages only to this person
    socketId: {
      type: String,
      required: true,
      index: true,
    },

    //* Display name of the collaborator (for showing in cursor label)
    fullName: {
      type: String,
      required: true,
    },

    //* Profile picture URL
    userAvatar: {
      type: String,
    },

    //* Unique color for this user's cursor
    //* So everyone's cursor looks different
    color: {
      type: String, //* e.g. "#FF5733"
      required: true,
    },

    //* Current mouse position
    //* Updated as they move mouse inside canvas
    cursor: {
      type: cursorSchema,
    },

    //* Is this person currently active or AFK?
    isActive: {
      type: Boolean,
      default: true,
    },

    //* Last time they did something
    //* After 1 hour of inactivity, this session auto-deletes
    lastActivity: {
      type: Date,
      default: Date.now,
      index: { expires: 3600 }, // MongoDB TTL: auto-delete after 3600 seconds (1 hour)
    },
  },
  { timestamps: true }
);

// Compound index for board and user tracking
//* This makes finding the current collaborators on a board faster, and also helps prevent duplicate sessions for the same user and board
collaborationSessionSchema.index({ boardId: 1, userId: 1 });

export const CollaborationSession = mongoose.model(
  "CollaborationSession",
  collaborationSessionSchema
);
