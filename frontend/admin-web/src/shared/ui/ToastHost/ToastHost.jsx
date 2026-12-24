import { useCallback, useState } from 'react';
import { IconCircleCheck } from '@tabler/icons-react';
import { ToastContext } from '../../hooks/useToast';
import s from './ToastHost.module.css';
export default function ToastHost({ children }) {
  const [msg, setMsg] = useState(null);
  const show = useCallback((m) => { setMsg(m); setTimeout(() => setMsg(null), 2200); }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg && <div className={s.toast}><IconCircleCheck size={20} stroke={2} />{msg}</div>}
    </ToastContext.Provider>
  );
}
