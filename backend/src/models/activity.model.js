import mongoose, { Schema } from "mongoose";

/**
 * ACTIVITY LOG SCHEMA
 * Records every action taken on a board
 * Used for:
 * - Audit trail (who did what and when)
 * - Undo/redo functionality
 * - Board history/timeline
 * - Notifications ("Sarah added a sticky note")
 */
const activitySchema = new Schema(
  {
    //* Which board this action happened on
    boardId: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true,
    },

    //* Who did this action
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
    },

    //* What action did they perform?
    //* Options:
    //* - created_board: New canvas made
    //* - added_node: New sticky note created
    //* - deleted_node: Sticky note removed
    //* - updated_node: Sticky note was edited
    //* - added_edge: Connection line drawn
    //* - deleted_edge: Connection line removed
    //* - invited_collaborator: Someone was invited
    //* - removed_collaborator: Someone was removed
    //* - archived_board: Board moved to trash
    //* - restored_board: Board recovered from trash
    //* - shared_board: Board shared publicly
    action: {
      type: String,
      required: true,
      enum: [
        "created_board",
        "added_node",
        "deleted_node",
        "updated_node",
        "added_edge",
        "deleted_edge",
        "invited_collaborator",
        "removed_collaborator",
        "archived_board",
        "restored_board",
        "shared_board",
      ],
      index: true,
    },

    //* What changed (for undo/redo)
    //* before: State of item before action
    //* after: State of item after action
    //* Can store any type of data
    changes: {
      before: mongoose.Schema.Types.Mixed, //* Can be object, string, number, etc.
      after: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

//* ========== DATABASE INDEXES ==========
//* Get activity history for a board (newest first)
//* Used for: "Show me all changes on this board"
activitySchema.index({ boardId: 1, createdAt: -1 }); // -1 = descending (newest first)

//* Get all activity by a specific user
//* Used for: "What has this person done?"
activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.model("Activity", activitySchema);
