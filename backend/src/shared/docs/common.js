import { z } from './zod.js';

export const PaginationMeta = z
  .object({
    page: z.number().int().min(1),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().min(0),
    hasNext: z.boolean(),
  })
  .openapi('PaginationMeta');

export const ErrorEnvelope = z
  .object({
    success: z.literal(false),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.any()).optional(),
    }),
  })
  .openapi('ErrorEnvelope');

export function envelope(dataSchema, description = 'Success') {
  return {
    description,
    content: {
      'application/json': {
        schema: z.object({
          success: z.literal(true),
          data: dataSchema,
          meta: PaginationMeta.optional(),
        }),
      },
    },
  };
}

const ERROR_DESCRIPTIONS = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Validation Error',
  429: 'Rate Limited',
};

export function errorResponses(codes = [400, 401, 403, 404, 422]) {
  const out = {};
  for (const code of codes) {
    out[code] = {
      description: ERROR_DESCRIPTIONS[code] || 'Error',
      content: { 'application/json': { schema: ErrorEnvelope } },
    };
  }
  return out;
}
