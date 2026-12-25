/**
 * Validate form or API payload against a Zod schema before dispatching a mutation.
 * @param {import('zod').ZodTypeAny} schema
 * @param {unknown} values
 * @returns {{ ok: boolean, data: any, errors: Record<string, string>, firstError: string | null }}
 */
export function validateWithZod(schema, values) {
  const parsed = schema.safeParse(values);
  if (parsed.success) {
    return { ok: true, data: parsed.data, errors: {}, firstError: null };
  }
  const errors = {};
  let firstError = null;
  for (const issue of parsed.error.issues) {
    const key = issue.path.length ? issue.path.join('.') : '_form';
    if (!errors[key]) errors[key] = issue.message;
    if (!firstError) firstError = issue.message;
  }
  return { ok: false, data: null, errors, firstError };
}
