import { respond } from '../../shared/http/respond.js';

export async function check(_req, res) {
  return respond.ok(res, { status: 'ok', service: 'blessings-api' });
}
