/**
 * Convert a snake_case DB row into camelCase plain object.
 * @param {Record<string, any> | null} row
 */
export function mapRow(row) {
  if (!row) return null;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase());
    out[camel] = v;
  }
  return out;
}

/**
 * Convert an array of snake_case DB rows to camelCase.
 * @param {Record<string, any>[]} rows
 */
export function mapRows(rows = []) {
  return rows.map(mapRow);
}
