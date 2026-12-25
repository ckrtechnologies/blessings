import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

export default function useGo() {
  const navigate = useNavigate();
  return useCallback(
    (path) => {
      if (!path) return;
      navigate(path.startsWith('/') ? path : `/${path}`);
    },
    [navigate]
  );
}
