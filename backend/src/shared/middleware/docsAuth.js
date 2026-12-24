import { docsConfig } from '../../config/secrets.js';

/**
 * Basic auth + X-Robots-Tag: noindex guard for /api/docs and /api/docs/openapi.json.
 */
export function docsAuth(req, res, next) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Blessings API Docs"');
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Docs authentication required' },
    });
  }

  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const sep = decoded.indexOf(':');
  const user = sep >= 0 ? decoded.slice(0, sep) : '';
  const pass = sep >= 0 ? decoded.slice(sep + 1) : '';

  if (user !== docsConfig.user || pass !== docsConfig.pass) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Blessings API Docs"');
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid docs credentials' },
    });
  }

  return next();
}
