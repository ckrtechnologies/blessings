export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const details = err?.data?.error?.details;
  if (details && typeof details === 'object') {
    const first = Object.entries(details)[0];
    if (first) return `${first[0]}: ${first[1]}`;
  }
  return err?.data?.error?.message || err?.error || err?.message || fallback;
}
