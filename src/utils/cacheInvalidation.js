import redis from "../config/redis.js";

export const clearAnalyticsCache = async () => {
  if (!redis) return;

  await redis.del(
    "analytics:summary",
    "analytics:task-status",
    "analytics:user-workload"
  );
};
