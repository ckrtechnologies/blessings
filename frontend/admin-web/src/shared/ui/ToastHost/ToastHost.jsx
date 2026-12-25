import { useCallback, useEffect, useRef, useState } from 'react';
import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react';
import { ToastContext } from '../../hooks/useToast';
import s from './ToastHost.module.css';

const ERROR_RE = /^(could not|unable to|failed|error|invalid|please |select |enter |upload |an unexpected|cannot |missing |something went wrong|validation|already |not found|clash)/i;

export default function ToastHost({ children }) {
  const [item, setItem] = useState(null);
  const timerRef = useRef(null);

  const push = useCallback((m, tone) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const text = typeof m === 'object' && m !== null ? m.text || m.message || '' : String(m || '');
    const resolvedTone =
      (typeof m === 'object' && m !== null && m.tone) ||
      tone ||
      (ERROR_RE.test(text.trim()) ? 'error' : 'success');
    setItem({ text, tone: resolvedTone });
    timerRef.current = setTimeout(() => setItem(null), resolvedTone === 'error' ? 3600 : 2200);
  }, []);

  const show = useCallback((m) => push(m), [push]);
  show.error = useCallback((m) => push(m, 'error'), [push]);
  show.success = useCallback((m) => push(m, 'success'), [push]);

  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {item && (
        <div className={`${s.toast} ${item.tone === 'error' ? s.toastError : ''}`} role="status">
          {item.tone === 'error' ? (
            <IconAlertCircle size={20} stroke={2} />
          ) : (
            <IconCircleCheck size={20} stroke={2} />
          )}
          <span>{item.text}</span>
        </div>
      )}
    </ToastContext.Provider>
  );
}
