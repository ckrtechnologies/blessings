import { Unprocessable } from '../errors/index.js';

/**
 * Validate params, query, headers, and body with Zod and store parsed values on `req.validated`.
 * @param {{ params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, headers?: import('zod').ZodTypeAny, body?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const details = {};

    for (const part of ['params', 'query', 'headers', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const parsed = schema.safeParse(req[part]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path.length > 0 ? issue.path.join('.') : part;
          details[key] = issue.message;
        }
      } else {
        validated[part] = parsed.data;
      }
    }

    if (Object.keys(details).length > 0) {
      return next(new Unprocessable('VALIDATION_ERROR', 'Validation failed', details));
    }

    req.validated = validated;
    return next();
  };
}
