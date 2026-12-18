import { useEffect, useState } from 'react';
import { useProto } from '../mocks/ProtoContext';
// Fake fetch: honours the workbench state switcher (default / loading / empty / error).
export default function useMockQuery(getData, deps = []) {
  const { screenState } = useProto();
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), 350); return () => clearTimeout(t); }, [screenState, nonce, ...deps]);
  const retry = () => setNonce((n) => n + 1);
  if (screenState === 'loading' || loading) return { status: 'loading', data: null, retry };
  if (screenState === 'error') return { status: 'error', data: null, retry };
  if (screenState === 'empty') return { status: 'empty', data: null, retry };
  return { status: 'ready', data: getData(), retry };
}
