import { useCallback, useEffect, useRef, useState } from 'react';
import { IconAlertCircle, IconCircleCheck, IconX } from '@tabler/icons-react';
import { ToastContext } from '../../hooks/useToast';
import s from './ToastHost.module.css';

const ERROR_RE = /^(could not|unable to|failed|error|invalid|please |select |enter |upload |an unexpected|cannot |missing |something went wrong|validation|already |not found|clash)/i;

export default function ToastHost({ children }) {
  const [item, setItem] = useState(null);
  const timerRef = useRef(null);
  const hoveredRef = useRef(false);

  const scheduleHide = useCallback((ms) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (hoveredRef.current) return;
    timerRef.current = setTimeout(() => setItem(null), ms);
  }, []);

  const push = useCallback((m, tone) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const text = typeof m === 'object' && m !== null ? m.text || m.message || '' : String(m || '');
    const resolvedTone =
      (typeof m === 'object' && m !== null && m.tone) ||
      tone ||
      (ERROR_RE.test(text.trim()) ? 'error' : 'success');
    setItem({ text, tone: resolvedTone });
    scheduleHide(resolvedTone === 'error' ? 4000 : 2400);
  }, [scheduleHide]);

  const show = useCallback((m) => push(m), [push]);
  show.error = useCallback((m) => push(m, 'error'), [push]);
  show.success = useCallback((m) => push(m, 'success'), [push]);

  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {item && (
        <div
          className={`${s.toast} ${item.tone === 'error' ? s.toastError : ''}`}
          role="status"
          onMouseEnter={() => {
            hoveredRef.current = true;
            if (timerRef.current) clearTimeout(timerRef.current);
          }}
          onMouseLeave={() => {
            hoveredRef.current = false;
            scheduleHide(item.tone === 'error' ? 2500 : 1800);
          }}
        >
          {item.tone === 'error' ? (
            <IconAlertCircle size={20} stroke={2} style={{ flexShrink: 0 }} />
          ) : (
            <IconCircleCheck size={20} stroke={2} style={{ flexShrink: 0 }} />
          )}
          <span style={{ flex: 1 }}>{item.text}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              hoveredRef.current = false;
              if (timerRef.current) clearTimeout(timerRef.current);
              setItem(null);
            }}
            style={{
              border: 0,
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              padding: 2,
              display: 'inline-flex',
              opacity: 0.85,
            }}
          >
            <IconX size={16} stroke={2} />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}
