import { useEffect, useRef, useState } from 'react';
import { usePrototype } from '../../context/PrototypeContext';
import PhoneFrame from './PhoneFrame';
import BrowserFrame from './BrowserFrame';
import s from './Canvas.module.css';

export default function Canvas({ domain }) {
  const { zoom, viewport } = usePrototype();
  const ref = useRef(null);
  const [box, setBox] = useState({ w: 1200, h: 900 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const m = domain.manifest;
  const App = domain.App;
  const mobile = m.type === 'mobile';
  const baseW = mobile ? m.frame.width + 28 : viewport;
  // Zoom scales the frame only. Mobile fits the canvas height at 100%; web viewports shrink to the canvas width.
  const fit = mobile ? Math.min(1, (box.h - 32) / (m.frame.height + 28)) : Math.min(1, (box.w - 48) / baseW);
  const scale = Math.max(0.3, (zoom / 100) * fit);
  const baseH = mobile ? m.frame.height + 28 : Math.max(560, (box.h - 40) / scale);
  return (
    <main className={s.canvas} ref={ref}>
      <div className={s.holder} style={{ width: baseW * scale, height: baseH * scale }}>
        <div className={s.scaled} style={{ width: baseW, height: baseH, transform: `scale(${scale})` }}>
          {mobile
            ? <PhoneFrame width={m.frame.width} height={m.frame.height}><App /></PhoneFrame>
            : <BrowserFrame url={`blessings.ckrtechnologies.in/${m.id}`} height={baseH}><App /></BrowserFrame>}
        </div>
      </div>
    </main>
  );
}
