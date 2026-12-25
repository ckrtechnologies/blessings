import { useMemo, useState } from 'react';
import { IconEdit, IconKey, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { CreateUserSchema, ResetPasswordSchema, UpdateUserSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import {
  useCreateUserMutation,
  useGetTherapyTypesQuery,
  useGetUsersQuery,
  useResetUserPasswordMutation,
  useUpdateUserMutation,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-15', title: 'Users & Teachers', path: 'staff', section: 'Setup', states: ['default', 'loading', 'error'] };

const ROLE_OPTS = [
  { value: 'therapist', label: 'Therapist / Teacher' },
  { value: 'front_desk', label: 'Front Desk' },
  { value: 'admin', label: 'Admin' },
];
const ACCESS_OPTS = [
  { value: 'full', label: 'Full Admin' },
  { value: 'fees_reports', label: 'Fees & Reports' },
];
const STATUS_OPTS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function A15StaffRoles() {
  const go = useGo();
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const usersQ = useGetUsersQuery();
  const spQ = useGetTherapyTypesQuery();
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
  const [resetPw, { isLoading: resetting }] = useResetUserPasswordMutation();

  const therapies = Array.isArray(spQ.data) ? spQ.data : spQ.data?.items || [];

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    role: 'therapist',
    adminAccess: 'full',
    name: '',
    mobile: '',
    email: '',
    speciality: '',
    shift: '09:00 AM – 06:00 PM',
    empCode: '',
    status: 'active',
    password: '',
    salary: '',
    pan: '',
    bankAccount: '',
    ifsc: '',
    experienceYears: '',
  });
  const [errs, setErrs] = useState({});

  const [pwUser, setPwUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [pwErr, setPwErr] = useState('');

  const rows = useMemo(() => {
    const list = Array.isArray(usersQ.data) ? usersQ.data : usersQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((u) => {
      if (roleFilter === 'all' && u.role === 'parent') return false;
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.name || ''} ${u.mobile || ''} ${u.empCode || ''} ${u.speciality || ''} ${u.role || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usersQ.data, roleFilter, term]);

  const openCreate = () => {
    setModalMode('create');
    setEditingId(null);
    setForm({
      role: 'therapist',
      adminAccess: 'full',
      name: '',
      mobile: '',
      email: '',
      speciality: '',
      shift: '09:00 AM – 06:00 PM',
      empCode: '',
      status: 'active',
      password: '',
      salary: '',
      pan: '',
      bankAccount: '',
      ifsc: '',
      experienceYears: '',
    });
    setErrs({});
  };

  const openEdit = (u) => {
    const meta = u.employmentMeta || {};
    setModalMode('edit');
    setEditingId(u.id);
    setForm({
      role: u.role,
      adminAccess: u.adminAccess || 'full',
      name: u.name || '',
      mobile: u.mobile || '',
      email: u.email || '',
      speciality: u.speciality || '',
      shift: u.shift || '',
      empCode: u.empCode || '',
      status: u.status || 'active',
      password: '',
      salary: meta.salary ?? '',
      pan: meta.pan || '',
      bankAccount: meta.bankAccount || '',
      ifsc: meta.ifsc || '',
      experienceYears: meta.experienceYears ?? '',
    });
    setErrs({});
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const employmentMeta = {
      salary: form.salary === '' ? null : Number(form.salary),
      pan: form.pan.trim() || null,
      bankAccount: form.bankAccount.trim() || null,
      ifsc: form.ifsc.trim() || null,
      experienceYears: form.experienceYears === '' ? null : Number(form.experienceYears),
    };

    if (modalMode === 'create') {
      const cleanedMobile = form.mobile.replace(/\D/g, '').slice(-10);
      const payload = {
        role: form.role,
        adminAccess: form.role === 'admin' ? form.adminAccess : null,
        name: form.name,
        mobile: cleanedMobile,
        email: form.email.trim() || null,
        speciality: form.speciality.trim() || null,
        shift: form.shift.trim() || null,
        empCode: form.empCode.trim() || null,
        employmentMeta,
        password: form.password,
      };
      const v = validateWithZod(CreateUserSchema, payload);
      if (!v.ok) {
        setErrs(v.errors);
        toast.error(v.firstError || 'Check staff fields');
        return;
      }
      setErrs({});
      try {
        await createUser(v.data).unwrap();
        toast(`Created ${v.data.name}`);
        setModalMode(null);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Unable to create user'));
      }
      return;
    }

    const payload = {
      name: form.name,
      email: form.email.trim() || null,
      status: form.status,
      adminAccess: form.role === 'admin' ? form.adminAccess : null,
      speciality: form.speciality.trim() || null,
      shift: form.shift.trim() || null,
      empCode: form.empCode.trim() || null,
      employmentMeta,
    };
    const v = validateWithZod(UpdateUserSchema, payload);
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check staff fields');
      return;
    }
    setErrs({});
    try {
      await updateUser({ id: editingId, ...v.data }).unwrap();
      toast(`Updated ${v.data.name}`);
      setModalMode(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update user'));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const v = validateWithZod(ResetPasswordSchema, { newPassword });
    if (!v.ok) {
      setPwErr(v.firstError || 'Enter a valid password');
      return;
    }
    try {
      await resetPw({ id: pwUser.id, newPassword: v.data.newPassword }).unwrap();
      toast(`Reset password for ${pwUser.name}`);
      setPwUser(null);
      setNewPassword('');
      setPwErr('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to reset password'));
    }
  };

  const hdrs = ['S.No', 'Name', 'Role', 'Mobile', 'Speciality', 'Code', 'Status'];
  const rws = rows.map((u, i) => [i + 1, u.name, u.role, u.mobile, u.speciality || '—', u.empCode || '—', u.status]);

  return (
    <>
      <DataTable
        q={usersQ}
        rows={rows}
        title={`Staff & Users (${rows.length})`}
        activeFilterCount={(term.trim() ? 1 : 0) + (roleFilter !== 'all' ? 1 : 0)}
        onRow={(u) => go(`staff-360/${u.id}`)}
        columns={[
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
          {
            key: 'name',
            label: 'Staff',
            sortValue: (u) => u.name || '',
            render: (u) => (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Avatar id={u.avatarUrl || u.id} name={u.name} size="xs" />
                <b>{u.name}</b>
              </span>
            ),
          },
          { key: 'role', label: 'Role', render: (u) => <Badge tone="brand">{String(u.role).replace(/_/g, ' ')}</Badge> },
          { key: 'mobile', label: 'Mobile', render: (u) => u.mobile },
          { key: 'speciality', label: 'Speciality', render: (u) => u.speciality || '—' },
          { key: 'empCode', label: 'Code', render: (u) => u.empCode || '—' },
          { key: 'status', label: 'Status', render: (u) => <Badge tone={u.status === 'active' ? 'success' : 'neutral'}>{u.status}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            sort: false,
            render: (u) => (
              <span style={{ display: 'inline-flex', gap: 6 }}>
                <Button size="xs" block={false} variant="outline" onClick={(ev) => { ev.stopPropagation(); openEdit(u); }}>
                  <IconEdit size={13} />Edit
                </Button>
                <Button size="xs" block={false} variant="outline" onClick={(ev) => { ev.stopPropagation(); setPwUser(u); setNewPassword(''); setPwErr(''); }}>
                  <IconKey size={13} />Password
                </Button>
              </span>
            ),
          },
        ]}
        toolbar={
          <>
            <Button size="sm" block={false} onClick={openCreate}>
              <IconPlus size={15} />Add Staff / Teacher
            </Button>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search staff name, mobile or speciality…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            {[
              ['all', 'All Staff'],
              ['therapist', 'Teachers'],
              ['front_desk', 'Front Desk'],
              ['admin', 'Admins'],
              ['parent', 'Parents'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={roleFilter === val} onClick={() => setRoleFilter(val)}>{lbl}</Chip>
            ))}
          </>
        }
        empty="No staff users found"
        onExportCsv={() => { exportExcel('blessings-staff.csv', hdrs, rws); toast('Exported staff to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Staff & Users', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />

      <Modal open={!!modalMode} onClose={() => setModalMode(null)} title={modalMode === 'create' ? 'Add Staff / Teacher' : 'Edit Staff / Teacher'} size="lg">
        <form onSubmit={handleSave} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
            {modalMode === 'create' && (
              <SearchSelect label="Role" value={form.role} onChange={(val) => setForm({ ...form, role: val })} options={ROLE_OPTS} />
            )}
            {form.role === 'admin' && (
              <SearchSelect label="Admin Access" value={form.adminAccess} onChange={(val) => setForm({ ...form, adminAccess: val })} options={ACCESS_OPTS} />
            )}
            <Input label="Full Name" name="staff_full_name" autoComplete="off" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs.name} required />
            <Input label="Mobile (10 digits)" name="staff_mobile" autoComplete="off" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} error={errs.mobile} disabled={modalMode === 'edit'} required />
            <Input label="Email (optional)" name="staff_email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errs.email} />
            <SearchSelect label="Speciality" allowAll allLabel="None / General" value={form.speciality || 'all'} onChange={(val) => setForm({ ...form, speciality: val === 'all' ? '' : val })} options={therapies.map((t) => ({ value: t.name, label: t.name }))} />
            <Input label="Employee Code" name="staff_emp_code" autoComplete="off" value={form.empCode} onChange={(e) => setForm({ ...form, empCode: e.target.value })} />
            <Input label="Shift Timing" name="staff_shift" autoComplete="off" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} />
            <Input label="Experience (yrs)" name="staff_exp_years" autoComplete="off" type="number" min="0" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            <Input label="Monthly Salary (₹)" name="staff_salary" autoComplete="off" type="number" min="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
            <Input label="PAN" name="staff_pan" autoComplete="off" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} />
            <Input label="Bank Account" name="staff_bank_account" autoComplete="off" value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} />
            <Input label="IFSC" name="staff_ifsc_code" autoComplete="off" value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value })} />
            {modalMode === 'edit' && (
              <SearchSelect label="Status" value={form.status} onChange={(val) => setForm({ ...form, status: val })} options={STATUS_OPTS} />
            )}
            {modalMode === 'create' && (
              <Input label="Initial Password (min 8)" name="staff_initial_password" autoComplete="new-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errs.password} required />
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setModalMode(null)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={creating || updating} disabled={creating || updating}>
              {modalMode === 'create' ? 'Create Staff' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!pwUser} onClose={() => setPwUser(null)} title={pwUser ? `Reset Password — ${pwUser.name}` : 'Reset Password'} size="sm">
        <form onSubmit={handleResetPassword} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="New Password (min 8 chars)" name="reset_new_password" autoComplete="new-password" type="password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setPwErr(''); }} error={pwErr} required />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" size="sm" block={false} variant="outline" onClick={() => setPwUser(null)}>Cancel</Button>
            <Button type="submit" size="sm" block={false} loading={resetting} disabled={resetting}>Reset Password</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
