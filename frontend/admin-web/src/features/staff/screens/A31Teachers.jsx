// A-31 Teachers Master — matches prototype/admin-panel/features/staff/screens/A31Teachers.jsx
import { useState } from 'react';
import { IconPlus } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, DataTable, Input } from '../../../shared/ui/index.js';
import { useCreateUserMutation, useGetAllUsersQuery, useUpdateUserMutation } from '../api.js';

export default function A31Teachers() {
  const navigate = useNavigate();
  const { data, isLoading } = useGetAllUsersQuery('therapist');
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser] = useUpdateUserMutation();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [speciality, setSpeciality] = useState('Speech Therapy');
  const [shift, setShift] = useState('09:00-18:00');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await createUser({
        role: 'therapist',
        name: name.trim(),
        mobile: mobile.trim(),
        speciality: speciality.trim(),
        shift: shift.trim(),
        password,
      }).unwrap();
      setName('');
      setMobile('');
      setPassword('');
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Unable to create teacher');
    }
  };

  const columns = [
    { key: 'empCode', label: 'Emp Code', render: (r) => r.empCode || '—' },
    { key: 'name', label: 'Teacher', render: (r) => <strong>{r.name}</strong> },
    { key: 'speciality', label: 'Speciality', render: (r) => r.speciality || '—' },
    { key: 'shift', label: 'Shift', render: (r) => r.shift || '09:00-18:00' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            variant="secondary"
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              navigate('/timetable');
            }}
          >
            Schedule
          </Button>
          <Button
            variant="secondary"
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              updateUser({
                id: r.id,
                status: r.status === 'active' ? 'inactive' : 'active',
              });
            }}
          >
            {r.status === 'active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form
        onSubmit={handleCreate}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <Input label="Teacher Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Mobile (10 digits)" required value={mobile} onChange={(e) => setMobile(e.target.value)} />
        <Input label="Speciality" value={speciality} onChange={(e) => setSpeciality(e.target.value)} />
        <Input label="Shift" value={shift} onChange={(e) => setShift(e.target.value)} />
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" loading={creating}>
          <IconPlus size={16} /> Add Teacher
        </Button>
      </form>

      {err && (
        <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: 12, borderRadius: 8 }}>
          {err}
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading teachers…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-teachers"
          searchPlaceholder="Search teacher, speciality, or mobile…"
          emptyText="No teachers added yet."
        />
      )}
    </div>
  );
}
