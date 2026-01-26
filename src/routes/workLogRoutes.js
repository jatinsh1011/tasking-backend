import express from "express";
import {
  getMyWorkLogs,
  getTaskWorkLogs
} from "../controllers/workLogController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { managerOrAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

/* USER */
router.get("/my", getMyWorkLogs);

/* ADMIN / MANAGER */
router.get("/task/:id", managerOrAdmin, getTaskWorkLogs);

export default router;
