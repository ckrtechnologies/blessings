import { statusTones } from '../../theme/components.js';
import s from './ui.module.css';

export function Badge({ children, tone }) {
  const resolved = tone || statusTones[String(children || '').toLowerCase()] || 'neutral';
  return <span className={`${s.badge} ${s[`tone_${resolved}`]}`}>{children}</span>;
}

export default Badge;
