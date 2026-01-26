import express from "express";
import {
  createUser,
  getAllUsers,
  updateUser,
  deleteUser
} from "../controllers/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { adminOnly, managerOrAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, adminOnly, createUser);
router.get("/", authMiddleware, managerOrAdmin, getAllUsers);
router.put("/:id", authMiddleware, adminOnly, updateUser);
router.delete("/:id", authMiddleware, adminOnly,  deleteUser);

export default router;
