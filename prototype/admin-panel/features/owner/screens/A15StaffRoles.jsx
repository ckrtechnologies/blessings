import { useMemo, useState } from 'react';
import { IconEye, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-15', title: 'Users & Teachers', path: 'staff', section: 'Setup', states: ['default', 'loading', 'empty'] };

const DEFAULT_FORM = {
  role: 'Teacher',
  avatar: 'th1',
  name: '',
  gender: 'Female',
  dob: '',
  aadhaar: '',
  pan: '',
  phone: '',
  email: '',
  address: '',
  empCode: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: 'Full-time',
  designation: '',
  specialities: ['Speech Therapy'],
  room: 'Room 1',
  qualification: '',
  rciNo: '',
  salary: '',
  bankName: '',
  accountNo: '',
  ifsc: '',
  upiId: '',
  status: 'Active',
};

export default function A15StaffRoles() {
  const go = useGo();
  const toast = useToast();
  const { therapists, staffMembers, specialities, rooms, addTeacher, addStaffMember } = useProtoStore();
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);

  const activeSpecs = useMemo(() => specialities.filter((sp) => sp.active !== false), [specialities]);

  const combined = useMemo(() => {
    const tRows = (therapists || []).map((t) => ({
      ...t,
      role: 'Teacher',
      dept: t.specialities?.length ? t.specialities.join(', ') : t.speciality,
    }));
    const sRows = (staffMembers || []).map((s) => ({
      ...s,
      role: s.role || 'Front Desk',
      dept: s.designation || 'Reception & Operations',
    }));
    return [...tRows, ...sRows];
  }, [therapists, staffMembers]);

  const q = useMockQuery(() => combined, [combined]);

  const rows = useMemo(() => {
    return (q.data || []).filter((x) => {
      if (roleFilter === 'Teachers' && x.role !== 'Teacher') return false;
      if (roleFilter === 'Front Desk' && x.role !== 'Front Desk') return false;
      if (statusFilter !== 'All' && (x.status || 'Active') !== statusFilter) return false;
      if (term && !(x.name + (x.empCode || '') + (x.dept || '') + (x.phone || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, roleFilter, statusFilter, term]);

  const openAdd = () => {
    setForm({
      ...DEFAULT_FORM,
      specialities: [activeSpecs[0]?.name || 'Speech Therapy'],
      room: rooms[0]?.name || 'Room 1',
      joiningDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const toggleSpec = (name) => setForm((prev) => ({
    ...prev,
    specialities: prev.specialities.includes(name) ? prev.specialities.filter((x) => x !== name) : [...prev.specialities, name],
  }));

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast('Full name and mobile number are required');
      return;
    }
    if (form.role === 'Teacher' && !form.specialities.length) {
      toast('Select at least one therapy for a Teacher');
      return;
    }
    const payload = {
      ...form,
      name: form.name.trim(),
      aadhaar: form.aadhaar.replace(/\D/g, '').slice(-4),
      speciality: form.specialities.join(', '),
      designation: form.designation.trim() || (form.role === 'Teacher' ? 'Therapist / Special Educator' : 'Front Desk Executive'),
    };
    if (form.role === 'Teacher') {
      addTeacher(payload);
      toast(`Added Teacher ${payload.name}`);
    } else {
      addStaffMember(payload);
      toast(`Added Front Desk staff ${payload.name}`);
    }
    setModalOpen(false);
  };

  const exportHeaders = ['S.No', 'Emp Code', 'Name', 'Role', 'Therapies / Dept', 'Phone', 'Joined', 'Status'];
  const exportRows = rows.map((x, i) => [i + 1, x.empCode || x.id, x.name, x.role, x.dept || '—', x.phone || '—', x.joiningDate || '—', x.status || 'Active']);
  const onCsv = () => { exportExcel('blessings-admin-staff.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} staff to CSV`); };
  const onPdf = () => { if (!exportPdf('Teachers & Front Desk Staff', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Staff / Teacher', sortValue: (x) => x.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.avatar || x.id} name={x.name} role={x.role === 'Teacher' ? 'teacher' : 'frontdesk'} size="xs" /><span><b>{x.name}</b> <span className={p.muted}>({x.empCode || x.id})</span></span></span> },
    { key: 'role', label: 'Role', render: (x) => <Badge>{x.role}</Badge> },
    { key: 'dept', label: 'Therapies / Department', render: (x) => x.dept || '—' },
    { key: 'phone', label: 'Phone', render: (x) => x.phone || '—' },
    { key: 'joiningDate', label: 'Joined', render: (x) => (x.joiningDate ? formatDate(x.joiningDate) : '—') },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status || 'Active'}</Badge> },
    { key: 'act', label: '360', num: true, sort: false, render: (x) => <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={(ev) => { ev.stopPropagation(); go(`staff-detail/${x.id}`); }}><IconEye size={14} />View 360</button> },
  ];

  const activeFilters = (roleFilter !== 'All' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Users & Teachers"
        desc="Create Front Desk staff or Teachers with full employment profiles and open their 360° view."
        actions={<Button size="sm" block={false} onClick={openAdd}><IconPlus size={18} />Add staff / teacher</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(x) => go(`staff-detail/${x.id}`)}
        empty="No staff or teachers added yet"
        emptyText="Click Add staff / teacher to create a Front Desk or Teacher profile."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search name, code, role or therapy…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Teachers', 'Front Desk'].map((x) => <Chip key={x} active={roleFilter === x} onClick={() => setRoleFilter(x)}>{x}</Chip>)}
          {['All', 'Active', 'Probation', 'On leave'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Create ${form.role} Profile`}
        width="lg"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.name.trim() || !form.phone.trim()} onClick={save}>Create {form.role}</Button></>}
      >
        <Section title="1. Role & Identity">
          <SearchSelect label="Role *" value={form.role} onChange={(v) => setForm((x) => ({ ...x, role: v, avatar: v === 'Teacher' ? 'th1' : 'frontdesk' }))} options={['Teacher', 'Front Desk'].map((r) => ({ value: r, label: r }))} />
          <AvatarPicker role={form.role === 'Teacher' ? 'teacher' : 'student'} name={form.name} value={form.avatar} onChange={(v) => setForm((x) => ({ ...x, avatar: v }))} />
          <Input label="Full name *" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} placeholder={form.role === 'Teacher' ? 'e.g. Ms Priya Verma' : 'e.g. Ritika Chauhan'} />
          <Input label="Mobile (login) *" prefix="+91" value={form.phone} onChange={(e) => setForm((x) => ({ ...x, phone: e.target.value }))} placeholder="98120 11223" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((x) => ({ ...x, email: e.target.value }))} />
          <SearchSelect label="Gender" value={form.gender} onChange={(v) => setForm((x) => ({ ...x, gender: v }))} options={['Female', 'Male', 'Other'].map((g) => ({ value: g, label: g }))} />
          <Input label="Date of birth" type="date" value={form.dob} onChange={(e) => setForm((x) => ({ ...x, dob: e.target.value }))} />
          <Input label="Aadhaar (last 4 digits)" maxLength={4} value={form.aadhaar} onChange={(e) => setForm((x) => ({ ...x, aadhaar: e.target.value }))} />
          <Input label="PAN number" value={form.pan} onChange={(e) => setForm((x) => ({ ...x, pan: e.target.value }))} />
          <Full><Input label="Residential address" value={form.address} onChange={(e) => setForm((x) => ({ ...x, address: e.target.value }))} /></Full>
        </Section>

        <Section title="2. Employment & Qualifications">
          <Input label="Employee code" value={form.empCode} onChange={(e) => setForm((x) => ({ ...x, empCode: e.target.value }))} placeholder="Auto-generated if blank" />
          <Input label="Joining date *" type="date" value={form.joiningDate} onChange={(e) => setForm((x) => ({ ...x, joiningDate: e.target.value }))} />
          <SearchSelect label="Employment type" value={form.employmentType} onChange={(v) => setForm((x) => ({ ...x, employmentType: v }))} options={['Full-time', 'Part-time', 'Visiting / Consultant', 'Intern'].map((t) => ({ value: t, label: t }))} />
          <Input label="Designation" value={form.designation} onChange={(e) => setForm((x) => ({ ...x, designation: e.target.value }))} placeholder={form.role === 'Teacher' ? 'Senior Therapist' : 'Front Desk Executive'} />
          <SearchSelect label="Status" value={form.status} onChange={(v) => setForm((x) => ({ ...x, status: v }))} options={['Active', 'Probation', 'On leave', 'Inactive'].map((st) => ({ value: st, label: st }))} />
          {form.role === 'Teacher' && (
            <>
              <SearchSelect label="Default room" value={form.room} onChange={(v) => setForm((x) => ({ ...x, room: v }))} options={rooms.map((r) => ({ value: r.name, label: r.name }))} />
              <Input label="Qualification" value={form.qualification} onChange={(e) => setForm((x) => ({ ...x, qualification: e.target.value }))} placeholder="e.g. MASLP / BOT" />
              <Input label="RCI Registration No." value={form.rciNo} onChange={(e) => setForm((x) => ({ ...x, rciNo: e.target.value }))} />
              <Full>
                <div className={p.kv} style={{ borderBottom: 'none', paddingBottom: 4 }}><b>Therapies / Specialities *</b></div>
                <div className={p.chipWrap}>
                  {activeSpecs.map((sp) => <Chip key={sp.id} active={form.specialities.includes(sp.name)} onClick={() => toggleSpec(sp.name)}>{sp.name}</Chip>)}
                </div>
              </Full>
            </>
          )}
        </Section>

        <Section title="3. Payroll & Bank Details">
          <Input label="Monthly salary (₹)" type="number" value={form.salary} onChange={(e) => setForm((x) => ({ ...x, salary: e.target.value }))} />
          <Input label="Bank name" value={form.bankName} onChange={(e) => setForm((x) => ({ ...x, bankName: e.target.value }))} />
          <Input label="Account number" value={form.accountNo} onChange={(e) => setForm((x) => ({ ...x, accountNo: e.target.value }))} />
          <Input label="IFSC code" value={form.ifsc} onChange={(e) => setForm((x) => ({ ...x, ifsc: e.target.value }))} />
          <Input label="UPI ID" value={form.upiId} onChange={(e) => setForm((x) => ({ ...x, upiId: e.target.value }))} />
        </Section>
      </Modal>
    </>
  );
}
