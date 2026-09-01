import express from "express";
import { login, logout, registerAdmin } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/register-admin", registerAdmin);
router.post("/logout", logout);
router.get("/me", authMiddleware, async (req, res) => {
    res.json(req.user);
  });

export default router;
