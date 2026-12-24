import pg from 'pg';
import { dbConfig } from './secrets.js';
import logger from '../shared/logger.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: dbConfig.databaseUrl,
  application_name: 'blessings-api',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('connect', (client) => {
  client.query('SET search_path TO blessings, extensions').catch((err) => {
    logger.error({ err }, 'Failed to set search_path on Postgres client');
  });
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected Postgres pool error');
});

export default pool;
