import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true
    },

    description: String,

    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH"],
      default: "MEDIUM"
    },

    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },

    // 🔥 planning
    estimatedHours: {
      type: Number,
      required: true,
      min: 1
    },

    // 🔥 derived (sum of worklogs)
    loggedHours: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["TODO", "IN_PROGRESS", "DONE"],
      default: "TODO"
    }
  },
  { timestamps: true }
);

taskSchema.index({ workspace: 1, createdAt: -1 });

export default mongoose.model("Task", taskSchema);
