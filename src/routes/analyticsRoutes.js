import express from "express";
import {
  getTaskStatusAnalytics,
  getUserWorkloadAnalytics,
  getProductivityAnalytics,
  getSummaryAnalytics
} from "../controllers/analyticsController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import { managerOrAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

/* -------------------------------------------------
   All analytics routes are protected
-------------------------------------------------- */
router.use(authMiddleware);
router.use(managerOrAdmin);

/* -------------------------------------------------
   Analytics Endpoints
-------------------------------------------------- */

// summary cards (top level numbers)
router.get("/summary", getSummaryAnalytics);

// task status pie / bar chart
router.get("/tasks/status", getTaskStatusAnalytics);

// workload per user (table or bar chart)
router.get("/users/workload", getUserWorkloadAnalytics);

// productivity trend (line chart)
router.get("/productivity", getProductivityAnalytics);

export default router;
