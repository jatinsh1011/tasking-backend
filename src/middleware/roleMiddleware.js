import User from "../models/User.js";

export const adminOnly = async (req, res, next) => {
  const user = req.user;

  if (!user || user.role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access only" });
  }

  next();
};
export const managerOrAdmin = (req, res, next) => {

  if (!["MANAGER", "ADMIN"].includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }
  next();
};