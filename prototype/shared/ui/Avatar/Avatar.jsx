import avatars from '../../assets/avatars';
import s from './Avatar.module.css';

const STUDENT_KEYS = Array.from({ length: 50 }, (_, i) => `c${String(i + 1).padStart(2, '0')}`);
const TEACHER_KEYS = ['th1', 'th2', 'th3', 'th4', 'th5', 'th6'];
const PHOTO_KEYS = new Set([...STUDENT_KEYS, ...TEACHER_KEYS]);

export function pickAvatarKey(id = '', name = '', role = '') {
  if (id && (PHOTO_KEYS.has(id) || avatars[id])) return id;
  const seed = `${id || ''}${name || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const isTeacher = role === 'teacher' || /^th\d+/i.test(String(id));
  const pool = isTeacher ? TEACHER_KEYS : STUDENT_KEYS;
  return pool[hash % pool.length];
}

export function getAvatarUrl(id = '', name = '', role = '', src = '') {
  const raw = src || (typeof id === 'string' && (id.startsWith('data:') || id.startsWith('http') || id.startsWith('/')) ? id : null);
  if (raw) return raw;
  const key = pickAvatarKey(id, name, role);
  if (PHOTO_KEYS.has(key)) return `${import.meta.env.BASE_URL}avatars/${key}.jpg`;
  return avatars[key] || avatars.parent;
}

export default function Avatar({ id, src, name = '', role = '', size = 'md', ring }) {
  const resolved = getAvatarUrl(id, name, role, src);
  return <img className={[s.av, s[size], ring ? s.ring : ''].join(' ')} src={resolved} alt={name || ''} />;
}
