import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IconCamera, IconCheck, IconLock, IconMail, IconPhone, IconUser } from '@tabler/icons-react';
import { Avatar, Badge, Button, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import { setUser } from '../../../store/authSlice';
import { useChangePasswordMutation, useGetMeQuery, useUpdateMeMutation, useUploadAvatarMutation } from '../../../store/deskApi';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-25', title: 'My Profile', path: 'profile', section: 'Staff', states: ['default'] };

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');

export function resolveAvatarUrl(url) {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function FD25Profile() {
  const toast = useToast();
  const dispatch = useDispatch();
  const authUser = useSelector((s) => s.auth.user);
  const { data: meData } = useGetMeQuery();
  const [updateMe, { isLoading: savingProfile }] = useUpdateMeMutation();
  const [uploadAvatar, { isLoading: uploadingAvatar }] = useUploadAvatarMutation();
  const [changePassword, { isLoading: savingPassword }] = useChangePasswordMutation();

  const profile = meData?.user || authUser || {};
  const fileRef = useRef(null);

  const [name, setName] = useState(profile.name || '');
  const [email, setEmail] = useState(profile.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (meData?.user) {
      dispatch(setUser(meData.user));
      setName(meData.user.name || '');
      setEmail(meData.user.email || '');
    }
  }, [meData, dispatch]);

  const onPickFile = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast('Select a PNG, JPEG, or WEBP image');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Image must be 2 MB or smaller');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadAvatar({ dataUrl: String(reader.result) }).unwrap();
        if (res?.user) dispatch(setUser(res.user));
        toast('Profile photo updated');
      } catch (err) {
        toast(err?.data?.error?.message || 'Unable to upload photo');
      }
    };
    reader.readAsDataURL(file);
    ev.target.value = '';
  };

  const onSaveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast('Enter your full name');
      return;
    }
    try {
      const res = await updateMe({ name: name.trim(), email: email.trim() }).unwrap();
      if (res?.user) dispatch(setUser(res.user));
      toast('Profile saved');
    } catch (err) {
      toast(err?.data?.error?.message || 'Unable to save profile');
    }
  };

  const onChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) return toast('Enter your current password');
    if (newPassword.length < 8) return toast('New password must be at least 8 characters');
    if (newPassword !== confirmPassword) return toast('Passwords do not match');
    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Password updated');
    } catch (err) {
      toast(err?.data?.error?.message || 'Unable to update password');
    }
  };

  return (
    <>
      <PageHeader
        title="My Profile"
        desc="Manage your personal details, profile avatar, and account password."
      />

      <div className={p.half}>
        <form className={d.panelCard} onSubmit={onSaveProfile}>
          <div className={d.panelHead}>
            <b>Personal Information</b>
            <Badge>{profile.role === 'front_desk' ? 'Front Desk' : profile.role || 'Staff'}</Badge>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
            <Avatar id={resolveAvatarUrl(profile.avatarUrl) || 'frontdesk'} name={profile.name} size="lg" ring />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b>{profile.name || 'Staff Member'}</b>
              <span className={p.muted} style={{ fontSize: 13 }}>
                {profile.empCode || 'EMP'} · {profile.shift || '09:00–18:00'}
              </span>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={onPickFile}
                />
                <Button
                  type="button"
                  size="sm"
                  block={false}
                  variant="outline"
                  disabled={uploadingAvatar}
                  onClick={() => fileRef.current?.click()}
                >
                  <IconCamera size={16} />
                  {uploadingAvatar ? 'Uploading…' : 'Change photo'}
                </Button>
              </div>
            </div>
          </div>

          <Section title="Account Details">
            <Full>
              <Input label="Full Name *" icon={IconUser} value={name} onChange={(e) => setName(e.target.value)} />
            </Full>
            <Full>
              <Input label="Email Address" icon={IconMail} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@blessings.in" />
            </Full>
            <Input label="Mobile Number" icon={IconPhone} value={profile.mobile || ''} disabled />
            <Input label="Employee Code" value={profile.empCode || '—'} disabled />
          </Section>

          <div style={{ marginTop: 12 }}>
            <Button type="submit" size="sm" block={false} disabled={savingProfile}>
              <IconCheck size={16} />
              {savingProfile ? 'Saving…' : 'Save profile'}
            </Button>
          </div>
        </form>

        <form className={d.panelCard} onSubmit={onChangePassword}>
          <div className={d.panelHead}>
            <b>Security & Password</b>
          </div>
          <Section title="Change Password" desc="Use at least 8 characters.">
            <Full>
              <Input label="Current Password *" icon={IconLock} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </Full>
            <Full>
              <Input label="New Password *" icon={IconLock} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </Full>
            <Full>
              <Input label="Confirm New Password *" icon={IconLock} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </Full>
          </Section>
          <div style={{ marginTop: 12 }}>
            <Button type="submit" size="sm" block={false} disabled={savingPassword}>
              <IconLock size={16} />
              {savingPassword ? 'Updating…' : 'Update password'}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
