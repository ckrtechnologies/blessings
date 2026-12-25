try {
  process.loadEnvFile?.();
} catch {
  // .env optional when env vars are injected by PM2/Docker
}

const nodeEnv = process.env.NODE_ENV || 'development';

export const appConfig = {
  nodeEnv,
  port: Number(process.env.PORT || 4000),
  logLevel: process.env.LOG_LEVEL || 'info',
  corsOrigins: (process.env.CORS_ORIGINS || '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

export const dbConfig = {
  databaseUrl: process.env.DATABASE_URL || 'postgresql://blessings_user:blessings_pass@127.0.0.1:5432/postgres',
};

export const authConfig = {
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-prod',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-insecure-refresh-secret-change-in-prod',
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
};

export const redisConfig = {
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
};

export const storageConfig = {
  publicDir: process.env.CDN_PUBLIC_DIR || '../uploads',
  privateDir: process.env.CDN_PRIVATE_DIR || '../uploads-private',
};

export const integrationConfig = {
  youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
  youtubeChannel: process.env.YOUTUBE_CHANNEL || 'https://www.youtube.com/@ChandanMallik',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || 'dev-razorpay-webhook-secret',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
};

export const docsConfig = {
  user: process.env.DOCS_USER || 'ckr',
  pass: process.env.DOCS_PASS || 'blessings-docs',
};

export default {
  app: appConfig,
  db: dbConfig,
  auth: authConfig,
  redis: redisConfig,
  storage: storageConfig,
  integrations: integrationConfig,
  docs: docsConfig,
};
