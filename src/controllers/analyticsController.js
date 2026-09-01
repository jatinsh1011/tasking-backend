import Task from "../models/Task.js";
import WorkLog from "../models/WorkLog.js";
import User from "../models/User.js";
import redis from "../config/redis.js";

/* =========================================================
   DASHBOARD ANALYTICS (ADMIN / MANAGER)
   ========================================================= */

/* ---------------- TASK STATUS ANALYTICS ---------------- */
/*
  Shows:
  - Total tasks
  - TODO / IN_PROGRESS / DONE count
*/
export const getTaskStatusAnalytics = async (req, res) => {
  const cacheKey = `analytics:task-status:${req.user.workspace}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const data = await Task.aggregate([
      { $match: { workspace: req.user.workspace } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const formatted = {
      total: data.reduce((a, b) => a + b.count, 0),
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0
    };

    data.forEach((d) => {
      formatted[d._id] = d.count;
    });

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(formatted)); // 5 min cache
    }

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch task status analytics" });
  }
};

/* ---------------- USER WORKLOAD ANALYTICS ---------------- */
/*
  Shows:
  - How many tasks per user
  - Total estimated hours
  - Total logged hours
*/
export const getUserWorkloadAnalytics = async (req, res) => {
  // Version the key to avoid returning cached data produced before workspace
  // isolation was added to this aggregation.
  const cacheKey = `analytics:user-workload:v2:${req.user.workspace}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const data = await Task.aggregate([
      { $match: { workspace: req.user.workspace } },
      {
        $group: {
          _id: "$assignee",
          taskCount: { $sum: 1 },
          estimatedHours: { $sum: "$estimatedHours" },
          loggedHours: { $sum: "$loggedHours" }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$user._id",
          username: "$user.username",
          role: "$user.role",
          taskCount: 1,
          estimatedHours: 1,
          loggedHours: 1
        }
      }
    ]);

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(data));
    }

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch user workload analytics" });
  }
};

/* ---------------- PRODUCTIVITY ANALYTICS ---------------- */
/*
  Shows:
  - Total hours logged per day
  - Trend line for charts
*/
export const getProductivityAnalytics = async (req, res) => {
  const cacheKey = `analytics:productivity:${req.user.workspace}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const data = await WorkLog.aggregate([
      { $match: { workspace: req.user.workspace } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          totalHours: { $sum: "$hours" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(data));
    }

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch productivity analytics" });
  }
};

/* ---------------- OVERALL SUMMARY ---------------- */
/*
  Shows:
  - Total users
  - Total tasks
  - Total hours logged
*/
export const getSummaryAnalytics = async (req, res) => {
  const cacheKey = `analytics:summary:${req.user.workspace}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const [users, tasks, worklogs] = await Promise.all([
      User.countDocuments({ workspace: req.user.workspace }),
      Task.countDocuments({ workspace: req.user.workspace }),
      WorkLog.aggregate([
        { $match: { workspace: req.user.workspace } },
        { $group: { _id: null, hours: { $sum: "$hours" } } }
      ])
    ]);

    const summary = {
      totalUsers: users,
      totalTasks: tasks,
      totalLoggedHours: worklogs[0]?.hours || 0
    };

    if (redis) {
      await redis.setex(cacheKey, 300, JSON.stringify(summary));
    }

    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch summary analytics" });
  }
};
