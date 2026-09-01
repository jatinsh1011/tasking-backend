import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import generateToken from "../utils/generateToken.js";

export const registerAdmin = async (req, res) => {
  try {
    const { username, password, workspaceName } = req.body;

    if (!username?.trim() || !password || password.length < 8) {
      return res.status(400).json({
        message: "Username and a password of at least 8 characters are required"
      });
    }

    const existingUser = await User.findOne({ username: username.trim() });
    if (existingUser) {
      return res.status(409).json({ message: "Username already exists" });
    }

    const workspace = await Workspace.create({
      name: workspaceName?.trim() || `${username.trim()}'s workspace`
    });
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({
      username: username.trim(),
      password: hashedPassword,
      role: "ADMIN",
      workspace: workspace._id
    });
    workspace.owner = admin._id;
    await workspace.save();

    const token = generateToken(admin._id);
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      message: "Workspace created",
      user: {
        id: admin._id,
        username: admin.username,
        role: admin.role,
        workspace: workspace._id
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create workspace" });
  }
};

export const login = async (req, res) => {
  const { username, password } = req.body;

  const user = await User.findOne({ username });
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (!user.workspace) {
    return res.status(403).json({
      message: "This account has not been migrated to a workspace yet"
    });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = generateToken(user._id);

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    message: "Login successful",
    user: {
      id: user._id,
      username: user.username,
      role: user.role,
      workspace: user.workspace
    }
  });
};

export const logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out successfully" });
};
