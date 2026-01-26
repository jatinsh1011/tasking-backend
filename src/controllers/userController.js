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

    if (role === "ADMIN") {
      const existingAdmin = await User.findOne({ role: "ADMIN" });
      if (existingAdmin) {
        return res.status(400).json({ message: "Only one admin allowed" });
      }
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      password: hashedPassword,
      role
    });

    // 🔥 Invalidate users cache
    if (redis) {
      await redis.del("users:all");
    }
    await clearAnalyticsCache();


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
  const cacheKey = "users:all";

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
    const users = await User.find().select("-password");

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

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (role === "ADMIN" && user.role !== "ADMIN") {
      const existingAdmin = await User.findOne({ role: "ADMIN" });
      if (existingAdmin) {
        return res.status(400).json({ message: "Only one admin allowed" });
      }
    }

    if (username) user.username = username;
    if (role) user.role = role;

    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    // 🔥 Invalidate cache
    if (redis) {
      await redis.del("users:all");
      await redis.del(`user:${id}`);
    }
    await clearAnalyticsCache();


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

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "ADMIN") {
      return res.status(400).json({ message: "Admin cannot be deleted" });
    }

    await user.deleteOne();

    // 🔥 Invalidate cache
    if (redis) {
      await redis.del("users:all");
      await redis.del(`user:${id}`);
    }
    await clearAnalyticsCache();


    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete user" });
  }
};
