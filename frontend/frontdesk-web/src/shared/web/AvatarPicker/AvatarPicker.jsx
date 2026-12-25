import { useRef } from 'react';
import { IconUpload, IconX } from '@tabler/icons-react';
import { Avatar } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import s from './AvatarPicker.module.css';

const TEACHER_AVATARS = ['th1', 'th2', 'th3', 'th4', 'th5', 'th6'];
const STUDENT_AVATARS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c10', 'c11', 'c12'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export default function AvatarPicker({ label = 'Profile photo / Avatar', value, onChange, role = 'student', name = '' }) {
  const fileRef = useRef(null);
  const toast = useToast();
  const presets = role === 'teacher' ? TEACHER_AVATARS : STUDENT_AVATARS;
  const isCustom = typeof value === 'string' && (value.startsWith('data:') || value.startsWith('http') || value.startsWith('/cdn/'));

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      toast('Only JPG, PNG, or WebP images are supported');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Photo must be 2 MB or smaller');
      e.target.value = '';
      return;
    }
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
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onFile} />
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
