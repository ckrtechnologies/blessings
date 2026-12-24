import { useEffect, useMemo, useState } from 'react';
import { Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import p from '@shared/web/page.module.css';

const DEFAULT_FORM = {
  role: 'Teacher',
  avatar: 'th1',
  name: '',
  gender: 'Female',
  dob: '',
  aadhaar: '',
  pan: '',
  phone: '',
  password: '',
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

export default function StaffFormModal({ open, onClose, initialPerson = null, defaultRole = 'Teacher' }) {
  const toast = useToast();
  const { specialities, rooms, addTeacher, updateTeacher, addStaffMember, updateStaffMember } = useProtoStore();
  const activeSpecs = useMemo(() => specialities.filter((sp) => sp.active !== false), [specialities]);
  const isEdit = !!initialPerson?.id;

  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => {
    if (!open) return;
    if (initialPerson) {
      const specs = Array.isArray(initialPerson.specialities) && initialPerson.specialities.length
        ? initialPerson.specialities
        : (initialPerson.speciality ? initialPerson.speciality.split(',').map((s) => s.trim()).filter(Boolean) : [activeSpecs[0]?.name || 'Speech Therapy']);
      setForm({
        ...DEFAULT_FORM,
        ...initialPerson,
        role: initialPerson.role || defaultRole,
        phone: (initialPerson.phone || '').replace(/^\+91\s*/, ''),
        specialities: specs,
        room: initialPerson.room || rooms[0]?.name || 'Room 1',
        joiningDate: initialPerson.joiningDate || new Date().toISOString().slice(0, 10),
        salary: initialPerson.salary != null ? String(initialPerson.salary) : '',
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        role: defaultRole,
        avatar: defaultRole === 'Teacher' ? 'th1' : 'frontdesk',
        specialities: [activeSpecs[0]?.name || 'Speech Therapy'],
        room: rooms[0]?.name || 'Room 1',
        joiningDate: new Date().toISOString().slice(0, 10),
      });
    }
  }, [open, initialPerson, defaultRole, activeSpecs, rooms]);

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
    const cleanPhone = form.phone.trim();
    const formattedPhone = cleanPhone.startsWith('+91') ? cleanPhone : `+91 ${cleanPhone}`;
    const payload = {
      ...form,
      name: form.name.trim(),
      phone: isEdit ? formattedPhone : cleanPhone,
      aadhaar: (form.aadhaar || '').replace(/\D/g, '').slice(-4),
      speciality: form.specialities.join(', '),
      designation: (form.designation || '').trim() || (form.role === 'Teacher' ? 'Therapist / Special Educator' : 'Front Desk Executive'),
    };
    if (isEdit) {
      if (form.role === 'Teacher') {
        updateTeacher(initialPerson.id, payload);
        toast(`Updated Teacher ${payload.name}`);
      } else {
        updateStaffMember(initialPerson.id, payload);
        toast(`Updated ${payload.name}`);
      }
    } else if (form.role === 'Teacher') {
      addTeacher(payload);
      toast(`Added Teacher ${payload.name}`);
    } else {
      addStaffMember(payload);
      toast(`Added Front Desk staff ${payload.name}`);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${isEdit ? 'Edit' : 'Create'} ${form.role} Profile`}
      width="lg"
      footer={
        <>
          <Button size="sm" block={false} variant="outline" onClick={onClose}>Cancel</Button>
          <Button size="sm" block={false} disabled={!form.name.trim() || !form.phone.trim()} onClick={save}>
            {isEdit ? 'Save changes' : `Create ${form.role}`}
          </Button>
        </>
      }
    >
      <Section title="1. Role & Identity">
        <SearchSelect
          label="Role *"
          value={form.role}
          disabled={isEdit}
          onChange={(v) => setForm((x) => ({ ...x, role: v, avatar: v === 'Teacher' ? 'th1' : 'frontdesk' }))}
          options={['Teacher', 'Front Desk'].map((r) => ({ value: r, label: r }))}
        />
        <AvatarPicker role={form.role === 'Teacher' ? 'teacher' : 'student'} name={form.name} value={form.avatar} onChange={(v) => setForm((x) => ({ ...x, avatar: v }))} />
        <Input label="Full name *" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} placeholder={form.role === 'Teacher' ? 'e.g. Ms Priya Verma' : 'e.g. Ritika Chauhan'} />
        <Input label="Mobile (login) *" prefix="+91" value={form.phone} onChange={(e) => setForm((x) => ({ ...x, phone: e.target.value }))} placeholder="98120 11223" />
        <Input label="App login password" type="text" autoComplete="new-password" value={form.password} onChange={(e) => setForm((x) => ({ ...x, password: e.target.value }))} placeholder="Set password (min 6 chars)" />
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
  );
}
