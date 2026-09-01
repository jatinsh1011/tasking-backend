import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Task from "../src/models/Task.js";
import WorkLog from "../src/models/WorkLog.js";
import Workspace from "../src/models/Workspace.js";

dotenv.config();

if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is required");
}

await mongoose.connect(process.env.MONGO_URI);

try {
  const legacyUsers = await User.countDocuments({ workspace: { $exists: false } });
  if (legacyUsers === 0) {
    console.log("No legacy records need migration.");
  } else {
    const legacyAdmin = await User.findOne({
      role: "ADMIN",
      workspace: { $exists: false }
    });

    if (!legacyAdmin) {
      throw new Error("A legacy ADMIN user is required to own the migrated workspace");
    }

    const workspace = await Workspace.create({ name: "Migrated workspace" });
    await Promise.all([
      User.updateMany({ workspace: { $exists: false } }, { $set: { workspace: workspace._id } }),
      Task.updateMany({ workspace: { $exists: false } }, { $set: { workspace: workspace._id } }),
      WorkLog.updateMany({ workspace: { $exists: false } }, { $set: { workspace: workspace._id } })
    ]);
    workspace.owner = legacyAdmin._id;
    await workspace.save();

    console.log(`Migrated legacy data into workspace ${workspace._id}`);
  }
} finally {
  await mongoose.disconnect();
}
