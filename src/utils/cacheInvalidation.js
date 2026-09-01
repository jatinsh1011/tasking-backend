import redis from "../config/redis.js";

export const clearAnalyticsCache = async (workspaceId) => {
  if (!redis) return;

  await redis.del(
    `analytics:summary:${workspaceId}`,
    `analytics:task-status:${workspaceId}`,
    `analytics:user-workload:${workspaceId}`,
    `analytics:user-workload:v2:${workspaceId}`,
    `analytics:productivity:${workspaceId}`
  );
};
