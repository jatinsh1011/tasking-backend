import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getMyTaskStatusChart } from "../controllers/dashboardController.js";

const router = express.Router();

router.use(authMiddleware);
router.get("/my-tasks-status", getMyTaskStatusChart);

export default router;
