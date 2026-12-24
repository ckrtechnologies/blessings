import pool from '../../config/database.js';

/**
 * Run a parameterised SQL query against the pool or an active transaction client.
 * @param {import('pg').Pool | import('pg').PoolClient} client
 * @param {string} sql
 * @param {any[]} [params]
 */
export async function query(client, sql, params = []) {
  const target = client || pool;
  return target.query(sql, params);
}
