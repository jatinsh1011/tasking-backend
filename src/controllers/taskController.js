import Task from "../models/Task.js";
import WorkLog from "../models/WorkLog.js";
import redis from "../config/redis.js";
import { clearAnalyticsCache } from "../utils/cacheInvalidation.js";

/* ---------------- CREATE TASK (MANAGER / ADMIN) ---------------- */
export const createTask = async (req, res) => {
  try {
    const { title, description, priority, assignee, estimatedHours } = req.body;

    if (!title || !assignee || !estimatedHours) {
      return res.status(400).json({
        message: "Title, assignee and estimated hours are required"
      });
    }

    const task = await Task.create({
      title,
      description,
      priority,
      assignee,
      estimatedHours,
      createdBy: req.user.id
    });

    if (redis) {
      await redis.del("tasks:all");
      await redis.del(`tasks:user:${assignee}`);
    }
    await clearAnalyticsCache();


    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create task" });
  }
};

/* ---------------- GET ALL TASKS (ADMIN / MANAGER) ---------------- */
export const getAllTasks = async (req, res) => {
  const cacheKey = "tasks:all";

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const tasks = await Task.find()
      .populate("assignee", "username role")
      .populate("createdBy", "username")
      .sort({ createdAt: -1 });

    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(tasks));
    }

    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
};

/* ---------------- GET MY TASKS (USER) ---------------- */
export const getMyTasks = async (req, res) => {
  const cacheKey = `tasks:user:${req.user.id}`;

  try {
    if (redis) {
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const tasks = await Task.find({ assignee: req.user.id })
      .populate("createdBy", "username")
      .sort({ createdAt: -1 });

    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(tasks));
    }

    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch my tasks" });
  }
};

/* ---------------- UPDATE TASK (MANAGER / ADMIN) ---------------- */
export const updateTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (redis) {
      await redis.del("tasks:all");
      await redis.del(`tasks:user:${task.assignee}`);
    }
    await clearAnalyticsCache();


    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update task" });
  }
};

/* ---------------- DELETE TASK (MANAGER / ADMIN) ---------------- */
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    await WorkLog.deleteMany({ task: task._id }); // 🔥 delete logs too
    await task.deleteOne();

    if (redis) {
      await redis.del("tasks:all");
      await redis.del(`tasks:user:${task.assignee}`);
    }
    await clearAnalyticsCache();


    res.json({ message: "Task deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete task" });
  }
};

/* ---------------- LOG WORK (USER) ---------------- */
export const logWork = async (req, res) => {
  try {
    const { hours, comment } = req.body;

    if (!hours || hours <= 0) {
      return res.status(400).json({ message: "Invalid hours" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    if (task.assignee.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }

    // 🔥 create work log
    await WorkLog.create({
      task: task._id,
      user: req.user.id,
      hours,
      comment
    });

    // 🔥 recalc logged hours
    const total = await WorkLog.aggregate([
      { $match: { task: task._id } },
      { $group: { _id: null, sum: { $sum: "$hours" } } }
    ]);

    task.loggedHours = total[0]?.sum || 0;

    if (task.loggedHours === 0) task.status = "TODO";
    else if (task.loggedHours < task.estimatedHours)
      task.status = "IN_PROGRESS";
    else task.status = "DONE";

    await task.save();

    if (redis) {
      await redis.del(`tasks:user:${req.user.id}`);
      await redis.del("tasks:all");
      await redis.del(`worklogs:user:${req.user.id}`);
      await redis.del(`worklogs:task:${task._id}`);
    }
    await clearAnalyticsCache();

    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to log work" });
  }
};
