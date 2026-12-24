/**
 * Parse page & limit query params into SQL limit/offset and response meta builder.
 * @param {{ page?: number|string, limit?: number|string }} query
 */
export function parsePagination(query = {}) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
  const offset = (page - 1) * limit;
  return {
    page,
    limit,
    offset,
    toMeta(total) {
      return {
        page,
        limit,
        total,
        hasNext: offset + limit < total,
      };
    },
  };
}
