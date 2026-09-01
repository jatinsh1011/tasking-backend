import bcrypt from "bcryptjs";
import User from "../models/User.js";
import redis from "../config/redis.js";
import { clearAnalyticsCache } from "../utils/cacheInvalidation.js";

/* ---------------- CREATE USER ---------------- */
export const createUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
      return res.status(400).json({ message: "All fields required" });
    }

    if (!["USER", "MANAGER"].includes(role)) {
      return res.status(400).json({ message: "Admins are created through registration only" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      password: hashedPassword,
      role,
      workspace: req.user.workspace
    });

    // 🔥 Invalidate users cache
    if (redis) {
      await redis.del(`users:${req.user.workspace}`);
    }
    await clearAnalyticsCache(req.user.workspace);


    res.status(201).json({
      message: "User created",
      user: {
        id: user._id,
        username: user.username,
        role: user.role
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create user" });
  }
};

/* ---------------- GET ALL USERS ---------------- */
export const getAllUsers = async (req, res) => {
  const cacheKey = `users:${req.user.workspace}`;

  try {
    // 1️⃣ Try cache first
    if (redis) {
      const cachedUsers = await redis.get(cacheKey);
      if (cachedUsers) {
        console.log('fetched from redis');
        
        return res.json(JSON.parse(cachedUsers));
      }
    }

    // 2️⃣ Fallback to DB
    const users = await User.find({ workspace: req.user.workspace }).select("-password");

    // 3️⃣ Save to cache (60s TTL)
    if (redis) {
      await redis.setex(cacheKey, 60, JSON.stringify(users));
    }

    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

/* ---------------- UPDATE USER ---------------- */
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, role } = req.body;

    const user = await User.findOne({ _id: id, workspace: req.user.workspace });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (role && !["USER", "MANAGER"].includes(role)) {
      return res.status(400).json({ message: "Admin role cannot be assigned here" });
    }

    if (username) user.username = username;
    if (role) user.role = role;

    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    // 🔥 Invalidate cache
    if (redis) {
      await redis.del(`users:${req.user.workspace}`);
      await redis.del(`user:${id}`);
    }
    await clearAnalyticsCache(req.user.workspace);


    res.json({ message: "User updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update user" });
  }
};

/* ---------------- DELETE USER ---------------- */
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ _id: id, workspace: req.user.workspace });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "ADMIN") {
      return res.status(400).json({ message: "Admin cannot be deleted" });
    }

    await user.deleteOne();

    // 🔥 Invalidate cache
    if (redis) {
      await redis.del(`users:${req.user.workspace}`);
      await redis.del(`user:${id}`);
    }
    await clearAnalyticsCache(req.user.workspace);


    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete user" });
  }
};
