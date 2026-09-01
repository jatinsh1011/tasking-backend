import mongoose from "mongoose";

const workLogSchema = new mongoose.Schema(
  {
    // which task this log belongs to
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true
    },

    // who logged the work
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },

    // how many hours logged
    hours: {
      type: Number,
      required: true,
      min: 0.1
    },

    // optional comment
    comment: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

/* 🔥 Compound index for fast queries */
workLogSchema.index({ task: 1, createdAt: -1 });
workLogSchema.index({ user: 1, createdAt: -1 });
workLogSchema.index({ workspace: 1, createdAt: -1 });

export default mongoose.model("WorkLog", workLogSchema);
