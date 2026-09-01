import Task from "../models/Task.js";

export const getMyTaskStatusChart = async (req, res) => {
  try {
    const userId = req.user._id;
    const result = await Task.aggregate([
      {
        $match: {
          assignee: userId,
          workspace: req.user.workspace
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const response = {
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0
    };

    result.forEach((r) => {
      response[r._id] = r.count;
    });

    res.json(response);
  } catch (err) {
    console.error("Dashboard chart error", err);
    res.status(500).json({ message: "Failed to load dashboard chart" });
  }
};
