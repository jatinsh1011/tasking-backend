import express from "express";
import {
  createTask,
  getAllTasks,
  getMyTasks,
  updateTask,
  deleteTask,
  logWork
} from "../controllers/taskController.js";
import {
  getTaskWorkLogs,
  getMyWorkLogs
} from "../controllers/workLogController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { managerOrAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

/* ---------------- ALL ROUTES PROTECTED ---------------- */
router.use(authMiddleware);

/* ---------------- USER ROUTES ---------------- */

// my tasks
router.get("/my", getMyTasks);

// log work on a task
router.post("/:id/log", logWork);

// my work logs (for Worklog tab)
router.get("/my/worklogs", getMyWorkLogs);

/* ---------------- MANAGER / ADMIN ROUTES ---------------- */

// create task
router.post("/", managerOrAdmin, createTask);

// all tasks
router.get("/", managerOrAdmin, getAllTasks);

// update task
router.put("/:id", managerOrAdmin, updateTask);

// delete task
router.delete("/:id", managerOrAdmin, deleteTask);

// view logs of a task (admin/manager)
router.get("/:id/logs", managerOrAdmin, getTaskWorkLogs);

export default router;
