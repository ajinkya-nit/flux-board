import mongoose, { Schema } from "mongoose";

const positionSchema = new Schema(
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
  { _id: false } //* Don't create separate ID for this embedded doc
);

/**
 * NODE DATA SCHEMA (Embedded)
 * Stores styling and content for each sticky note
 */
const nodeDataSchema = new Schema(
  {
    text: {
      type: String,
      default: "",
    },

    //* Background color of the sticky note
    color: {
      type: String,
      default: "#fef08a", // Tailwind yellow-200
      enum: ["#fef08a", "#bfdbfe", "#bbf7d0", "#fbcfe8", "#e9d5ff"],  //restricts user from using any other color than these 5 options
    },
    shape: String,
    imageUrl: { type: String, match: /^https:\/\//i },
    items: [{ _id: false, id: String, text: String, done: Boolean }],
    points: [positionSchema],
    ink: String,
    weight: Number,
    highlight: Boolean,
    collapsed: Boolean,
    expandedHeight: Number,
    comments: {
      type: [new Schema({
        id: { type: String, required: true },
        author: { type: String, required: true },
        text: { type: String, required: true, maxlength: 1000 },
      }, { _id: false })],
      default: [],
    },
    fontFamily: {
      type: String,
      default: "'Inter', sans-serif",
      enum: [
        "'Inter', sans-serif",
        "'Poppins', sans-serif",
        "'Merriweather', serif",
        "'Fira Sans', sans-serif",
        "'Caveat', cursive",
      ],
    },
  },
  { _id: false }
);

const nodeSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      default: "stickyNote",
      enum: ["stickyNote", "shape", "image", "text", "code", "checklist", "frame", "stroke"],
    },
    parentId: String,
    width: Number,
    height: Number,
    hidden: Boolean,
    zIndex: Number,
    position: {
      type: positionSchema,
      required: true,
    },
    data: {
      type: nodeDataSchema,
      required: true,
    },
  },
  { _id: false }
);

const edgeSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      required: true,
      index: true,
    },
    target: {
      type: String,
      required: true,
      index: true,
    },
    animated: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const boardSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Board title is required"],
      trim: true,
      index: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    collaborators: [
      {
        userId: {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
        role: {
          type: String,
          enum: ["owner", "editor", "viewer"],
          default: "editor",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    nodes: [nodeSchema],
    edges: [edgeSchema],
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    thumbnail: {
      type: String, // URL to canvas thumbnail
    },
    thumbnailPublicId: {
      type: String,
      trim: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  { timestamps: true }
);

// Index for better querying
boardSchema.index({ owner: 1, isArchived: 1 });
boardSchema.index({ "collaborators.userId": 1 });

export const Board = mongoose.model("Board", boardSchema);
