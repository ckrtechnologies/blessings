import { useCallback, useState } from 'react';

/**
 * Live query adapter replacing the prototype's 350ms fake-timeout hook.
 * Screens pass `useMockQuery(() => dataSlice, deps)`.
 */
export default function useMockQuery(getData) {
  const [, setNonce] = useState(0);
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const data = typeof getData === 'function' ? getData() : getData;
  if (data === undefined) return { status: 'loading', data: null, retry };
  return { status: 'ready', data, retry };
}
