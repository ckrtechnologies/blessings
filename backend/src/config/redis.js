import { redisConfig } from './secrets.js';

export function getRedisConfig() {
  return { url: redisConfig.url };
}
