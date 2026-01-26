import WorkLog from "../models/WorkLog.js";
import redis from "../config/redis.js";

/* ---------------- GET MY WORK LOGS (USER) ---------------- */
export const getMyWorkLogs = async (req, res) => {
  const cacheKey = `worklogs:user:${req.user.id}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const logs = await WorkLog.find({ user: req.user.id })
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
  const cacheKey = `worklogs:task:${id}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const logs = await WorkLog.find({ task: id })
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
