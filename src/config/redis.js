import dotenv from "dotenv";
import Redis from "ioredis";

dotenv.config();
if (!process.env.REDIS_URL) {
  throw new Error("REDIS_URL is not defined in env");
}

const redis = new Redis(process.env.REDIS_URL);

redis.on("connect", () => {
  console.log("Redis connected (Upstash)");
});

redis.on("error", (err) => {
  console.error("Redis error", err);
});

export default redis;
