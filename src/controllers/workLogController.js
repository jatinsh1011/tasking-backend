import WorkLog from "../models/WorkLog.js";
import Task from "../models/Task.js";
import redis from "../config/redis.js";

/* ---------------- GET MY WORK LOGS (USER) ---------------- */
export const getMyWorkLogs = async (req, res) => {
  const cacheKey = `worklogs:user:${req.user.workspace}:${req.user.id}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const logs = await WorkLog.find({ user: req.user.id, workspace: req.user.workspace })
      .populate("task", "title")
      .sort({ createdAt: -1 });

    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(logs));
    }

    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch work logs" });
  }
};

/* ---------------- GET TASK WORK LOGS (MANAGER / ADMIN) ---------------- */
export const getTaskWorkLogs = async (req, res) => {
  const { id } = req.params;
  const cacheKey = `worklogs:task:${req.user.workspace}:${id}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const task = await Task.findOne({ _id: id, workspace: req.user.workspace });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const logs = await WorkLog.find({ task: id, workspace: req.user.workspace })
      .populate("user", "username role")
      .sort({ createdAt: -1 });

    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(logs));
    }

    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch task logs" });
  }
};
