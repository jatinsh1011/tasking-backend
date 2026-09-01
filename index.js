import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./src/config/db.js";
import redis from "./src/config/redis.js";
import authRoutes from "./src/routes/authRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import taskRoutes from "./src/routes/taskRoutes.js";
import workLogRoutes from "./src/routes/workLogRoutes.js";
import analyticsRoutes from "./src/routes/analyticsRoutes.js";
import dashboardRoutes from "./src/routes/dashboardRoutes.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

/* DB */
connectDB();

/* Redis (just initialize once) */
redis.ping();

/* Middleware */
app.use(
  cors({
    origin(origin, callback) {
      // Requests through the production reverse proxy have no cross-origin
      // browser request. Keep local tools working when no origin is sent.
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

/* Routes */
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/worklogs", workLogRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/api/health", async (req, res) => {
  const redisStatus = await redis.ping();
  res.json({
    status: "Jenkins5",
    redis: redisStatus,
  });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
