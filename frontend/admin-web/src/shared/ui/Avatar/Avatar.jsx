import avatars from '../../assets/avatars';
import s from './Avatar.module.css';

const STUDENT_KEYS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'];
const TEACHER_KEYS = ['th1', 'th2', 'th3', 'th4', 'th5', 'th6'];

export function pickAvatarKey(id = '', name = '', role = '') {
  if (id && avatars[id]) return id;
  const seed = `${id || ''}${name || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const isTeacher = role === 'teacher' || /^th\d+/i.test(String(id));
  const pool = isTeacher ? TEACHER_KEYS : STUDENT_KEYS;
  return pool[hash % pool.length];
}

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');

export default function Avatar({ id, src, name = '', role = '', size = 'md', ring }) {
  const raw = src || (typeof id === 'string' && (id.startsWith('data:') || id.startsWith('http') || id.startsWith('/')) ? id : null);
  const full = raw && raw.startsWith('/cdn/') ? `${API_ORIGIN}${raw}` : raw;
  const resolved = full || avatars[pickAvatarKey(id, name, role)] || avatars.parent;
  return <img className={[s.av, s[size], ring ? s.ring : ''].join(' ')} src={resolved} alt={name || ''} />;
}
