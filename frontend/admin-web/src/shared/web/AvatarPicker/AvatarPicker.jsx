import { useRef } from 'react';
import { IconUpload, IconX } from '@tabler/icons-react';
import { Avatar } from '@shared/ui';
import s from './AvatarPicker.module.css';

const TEACHER_AVATARS = ['th1', 'th2', 'th3', 'th4', 'th5', 'th6'];
const STUDENT_AVATARS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'];

export default function AvatarPicker({ label = 'Profile photo / Avatar', value, onChange, role = 'student', name = '' }) {
  const fileRef = useRef(null);
  const presets = role === 'teacher' ? TEACHER_AVATARS : STUDENT_AVATARS;
  const isCustom = typeof value === 'string' && (value.startsWith('data:') || value.startsWith('http'));

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className={s.wrap}>
      <span className={s.lbl}>{label}</span>
      <div className={s.row}>
        <Avatar id={value || presets[0]} name={name} role={role} size="lg" ring />
        <div className={s.right}>
          <div className={s.presets}>
            {presets.map((k) => (
              <button
                key={k}
                type="button"
                className={[s.pick, value === k ? s.active : ''].join(' ')}
                onClick={() => onChange(k)}
                title={`Select avatar ${k}`}
              >
                <Avatar id={k} size="sm" />
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
            <button type="button" className={s.uploadBtn} onClick={() => fileRef.current?.click()}>
              <IconUpload size={14} /> Upload photo
            </button>
            {isCustom && (
              <button type="button" className={s.clearBtn} onClick={() => onChange(presets[0])}>
                <IconX size={14} /> Use preset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
