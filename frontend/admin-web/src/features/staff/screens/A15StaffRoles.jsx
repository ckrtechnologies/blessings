// A-15 Users & Roles — matches prototype/admin-panel/features/owner/screens/A15StaffRoles.jsx
import { useState } from 'react';
import { IconKey, IconPlus } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input, SearchableSelect } from '../../../shared/ui/index.js';
import {
  useCreateUserMutation,
  useGetAllUsersQuery,
  useResetUserPasswordMutation,
  useUpdateUserMutation,
} from '../api.js';

const ROLES = [
  { value: 'front_desk', label: 'Front Desk' },
  { value: 'therapist', label: 'Therapist' },
  { value: 'admin', label: 'Admin' },
];

export default function A15StaffRoles() {
  const [roleFilter, setRoleFilter] = useState('');
  const { data, isLoading } = useGetAllUsersQuery(roleFilter || undefined);
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser] = useUpdateUserMutation();
  const [resetPw] = useResetUserPasswordMutation();

  const [role, setRole] = useState('front_desk');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await createUser({
        role,
        adminAccess: role === 'admin' ? 'full' : null,
        name: name.trim(),
        mobile: mobile.trim(),
        password,
      }).unwrap();
      setMsg(`Created ${role} user ${name}.`);
      setName('');
      setMobile('');
      setPassword('');
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Unable to create user');
    }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (r) => <strong>{r.name}</strong> },
    { key: 'role', label: 'Role', render: (r) => <Badge tone="info">{r.role}</Badge> },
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
            onClick={async (e) => {
              e.stopPropagation();
              await resetPw({ id: r.id, newPassword: 'Blessings@2026' });
              setMsg(`Reset password for ${r.name} to Blessings@2026`);
            }}
          >
            <IconKey size={13} /> Reset PW
          </Button>
          {r.role !== 'super_admin' && (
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
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}
      {err && (
        <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: 12, borderRadius: 8 }}>
          {err}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <SearchableSelect label="Role" allLabel="Front Desk" options={ROLES} value={role} onChange={(v) => v && setRole(v)} />
        <Input label="Full Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Mobile" required value={mobile} onChange={(e) => setMobile(e.target.value)} />
        <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" loading={creating}>
          <IconPlus size={16} /> Create Staff
        </Button>
      </form>

      <div style={{ width: 220 }}>
        <SearchableSelect
          label="Filter by Role"
          allLabel="All Users"
          options={[...ROLES, { value: 'parent', label: 'Parent' }]}
          value={roleFilter}
          onChange={setRoleFilter}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading users…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-users"
          searchPlaceholder="Search name, role, or mobile…"
          emptyText="No users found."
        />
      )}
    </div>
  );
}
