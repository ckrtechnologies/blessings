import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatINR } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import { INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-04', title: 'Add Student', path: 'admission', section: 'Students', states: ['default'] };

export default function A04NewAdmission() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { students, enquiries, intakes, therapists, specialities, feeSlabs, admitStudent, updateStudent } = useProtoStore();

  const existing = useMemo(() => (id ? students.find((x) => x.id === id) : null), [id, students]);
  const enq = useMemo(() => (id && !existing ? enquiries.find((x) => x.id === id) : null), [id, existing, enquiries]);
  const savedIntake = enq ? (intakes[enq.id] || {}) : {};
  const activeTherapies = useMemo(() => specialities.filter((t) => t.active !== false), [specialities]);

  const [child, setChild] = useState(() => ({
    avatar: existing?.avatar || 'c01',
    name: existing?.name || savedIntake.name || enq?.child || '',
    dob: existing?.dob || '2021-03-14',
    age: String(existing?.age || savedIntake.age || enq?.age || 4),
    gender: existing?.gender || savedIntake.gender || 'Boy',
    place: existing?.area || savedIntake.place || 'Karnal',
    weight: existing?.weight || savedIntake.weight || '',
    height: existing?.height || savedIntake.height || '',
    diagnosis: existing?.concern || savedIntake.diagnosis || enq?.concern || 'Speech delay',
    aadhaar: existing?.aadhaar || savedIntake.aadhaar || '',
    address: existing?.address || savedIntake.place || '',
  }));
  const [yes, setYes] = useState(existing?.conditions || savedIntake.conditions || []);
  const [allergyNote, setAllergyNote] = useState(existing?.allergyNote || '');
  const [medicines, setMedicines] = useState(existing?.medicines || savedIntake.medicines || 'None');
  const [mother, setMother] = useState({
    name: existing?.mother?.name || savedIntake.motherName || (existing?.relation !== 'Father' ? existing?.parent : '') || enq?.parent || '',
    phone: (existing?.mother?.phone || savedIntake.motherPhone || (enq?.phone || '')).replace(/^\+91\s*/, ''),
    occ: existing?.mother?.occ || savedIntake.motherOcc || '',
  });
  const [father, setFather] = useState({
    name: existing?.father?.name || savedIntake.fatherName || (existing?.relation === 'Father' ? existing?.parent : '') || '',
    phone: (existing?.father?.phone || savedIntake.fatherPhone || '').replace(/^\+91\s*/, ''),
    occ: existing?.father?.occ || savedIntake.fatherOcc || '',
  });
  const [login, setLogin] = useState({
    relation: existing?.relation || 'Mother',
    phone: (existing?.phone || enq?.phone || '').replace(/^\+91\s*/, ''),
    email: existing?.email || '',
  });
  const [rows, setRows] = useState(
    existing?.therapies?.length
      ? existing.therapies
      : [{ t: activeTherapies[0]?.id || 'speech', th: therapists[0]?.id || '' }]
  );
  const [slab, setSlab] = useState(String(existing?.hours || 1));
  const [disc, setDisc] = useState(String(existing?.discount || 0));
  const [startDate, setStartDate] = useState(() => existing?.since || new Date().toISOString().slice(0, 10));
  const [showErrors, setShowErrors] = useState(false);

  const fee = feeSlabs.find((f) => f.hours === Number(slab))?.fee || 11000;
  const net = Math.max(0, fee - (Number(disc) || 0));

  const errors = {};
  if (!child.name.trim()) errors.childName = 'Child name is required';
  if (!child.age) errors.age = 'Age is required';
  if (!(mother.name.trim() || father.name.trim())) errors.parentName = 'At least one parent name is required';
  if (!(login.phone.trim() || mother.phone.trim() || father.phone.trim())) errors.phone = 'Parent mobile is required';

  const submit = () => {
    setShowErrors(true);
    if (Object.keys(errors).length) {
      toast('Please fill all mandatory fields');
      return;
    }
    const rawPhone = (login.phone || mother.phone || father.phone).trim();
    const formattedPhone = rawPhone.startsWith('+91') ? rawPhone : `+91 ${rawPhone}`;
    const parentName = login.relation === 'Father' ? (father.name || mother.name || 'Parent') : (mother.name || father.name || 'Parent');
    if (existing) {
      updateStudent(existing.id, {
        avatar: child.avatar,
        name: child.name.trim(),
        age: Number(child.age) || existing.age,
        dob: child.dob,
        gender: child.gender,
        weight: child.weight,
        height: child.height,
        aadhaar: child.aadhaar,
        concern: child.diagnosis,
        parent: parentName,
        relation: login.relation,
        phone: formattedPhone,
        email: login.email,
        area: child.place,
        address: child.address,
        father,
        mother,
        hours: Number(slab) || existing.hours,
        discount: Math.max(0, Number(disc) || 0),
        therapies: rows.filter((r) => r.t),
        conditions: yes,
        alerts: yes.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c)),
        allergyNote,
        medicines,
        since: startDate || existing.since,
      });
      toast(`Updated ${child.name.trim()}`);
      go(`student/${existing.id}`);
      return;
    }
    const admCode = admitStudent({
      enquiryId: enq?.id,
      avatar: child.avatar,
      name: child.name.trim(),
      age: Number(child.age) || 4,
      dob: child.dob,
      gender: child.gender,
      weight: child.weight,
      height: child.height,
      aadhaar: child.aadhaar,
      concern: child.diagnosis,
      parent: parentName,
      relation: login.relation,
      phone: formattedPhone,
      email: login.email,
      area: child.place,
      address: child.address,
      father,
      mother,
      hours: slab,
      discount: Math.max(0, Number(disc) || 0),
      therapies: rows.filter((r) => r.t),
      conditions: yes,
      allergyNote,
      medicines,
      startDate,
    });
    toast(`Admitted ${child.name} as ${admCode}`);
    go('students');
  };

  return (
    <>
      <PageHeader
        crumbs={existing ? ['Students', existing.name, 'Edit'] : undefined}
        title={existing ? `Edit Student · ${existing.name}` : 'New Admission'}
        desc={existing ? 'Update child details, therapies, fee slab, and monthly discount (Super Admin only).' : 'Register a child, set therapies & teachers, configure fee plan, and generate parent app login.'}
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go(existing ? `student/${existing.id}` : 'students')}><IconArrowLeft size={16} />{existing ? 'Back to Student 360' : 'Back to Students'}</Button>}
      />

      {showErrors && Object.keys(errors).length > 0 && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
          Missing required fields: {Object.values(errors).join(' · ')}
        </div>
      )}

      <div className={s.form}>
        <Section title="1. Child details">
          <AvatarPicker role="student" name={child.name} value={child.avatar} onChange={(v) => setChild((c) => ({ ...c, avatar: v }))} />
          <Input label="Child's full name *" value={child.name} onChange={(e) => setChild((c) => ({ ...c, name: e.target.value }))} error={showErrors ? errors.childName : ''} placeholder="e.g. Aarav Sharma" />
          <Input label="Date of birth" type="date" value={child.dob} onChange={(e) => setChild((c) => ({ ...c, dob: e.target.value }))} />
          <Input label="Age (yrs) *" type="number" value={child.age} onChange={(e) => setChild((c) => ({ ...c, age: e.target.value }))} error={showErrors ? errors.age : ''} />
          <SearchSelect label="Gender" value={child.gender} onChange={(v) => setChild((c) => ({ ...c, gender: v }))} options={['Boy', 'Girl', 'Other'].map((g) => ({ value: g, label: g }))} />
          <Input label="Diagnosis / Concern" value={child.diagnosis} onChange={(e) => setChild((c) => ({ ...c, diagnosis: e.target.value }))} />
          <Input label="Area / City" value={child.place} onChange={(e) => setChild((c) => ({ ...c, place: e.target.value }))} />
          <Input label="Aadhaar (last 4 digits)" maxLength={4} value={child.aadhaar} onChange={(e) => setChild((c) => ({ ...c, aadhaar: e.target.value }))} />
          <Full><Input label="Address" value={child.address} onChange={(e) => setChild((c) => ({ ...c, address: e.target.value }))} /></Full>
        </Section>

        <Section title="2. Health & conditions">
          <Full><div className={s.chipWrap}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={yes.includes(c)} onClick={() => setYes(yes.includes(c) ? yes.filter((x) => x !== c) : [...yes, c])}>{c}</Chip>)}</div></Full>
          <Input label="Food allergy details" value={allergyNote} onChange={(e) => setAllergyNote(e.target.value)} />
          <Input label="Current medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
        </Section>

        <Section title="3. Parent & app login">
          <Input label="Mother's name *" value={mother.name} onChange={(e) => setMother((m) => ({ ...m, name: e.target.value }))} error={showErrors ? errors.parentName : ''} />
          <Input label="Mother's mobile" prefix="+91" value={mother.phone} onChange={(e) => setMother((m) => ({ ...m, phone: e.target.value }))} />
          <Input label="Father's name" value={father.name} onChange={(e) => setFather((f) => ({ ...f, name: e.target.value }))} />
          <Input label="Father's mobile" prefix="+91" value={father.phone} onChange={(e) => setFather((f) => ({ ...f, phone: e.target.value }))} />
          <SearchSelect label="Primary app login" value={login.relation} onChange={(v) => setLogin((l) => ({ ...l, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
          <Input label="Login mobile *" prefix="+91" value={login.phone} onChange={(e) => setLogin((l) => ({ ...l, phone: e.target.value }))} error={showErrors ? errors.phone : ''} />
        </Section>

        <Section title="4. Therapies, teachers & fee plan">
          <Full>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {rows.map((r, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end' }}>
                  <SearchSelect label={i === 0 ? 'Therapy' : undefined} value={r.t} onChange={(v) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, t: v } : x)))} options={activeTherapies.map((t) => ({ value: t.id, label: t.name }))} />
                  <SearchSelect label={i === 0 ? 'Teacher' : undefined} value={r.th} onChange={(v) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, th: v } : x)))} options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))} placeholder="Select teacher…" />
                  <Button size="sm" block={false} variant="ghost" disabled={rows.length <= 1} onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}><IconTrash size={16} /></Button>
                </div>
              ))}
              <div><Button size="sm" block={false} variant="outline" onClick={() => setRows((prev) => [...prev, { t: activeTherapies[0]?.id || 'speech', th: therapists[0]?.id || '' }])}><IconPlus size={16} />Add therapy</Button></div>
            </div>
          </Full>
          <SearchSelect label="Hours per day *" value={slab} onChange={setSlab} options={feeSlabs.map((f) => ({ value: String(f.hours), label: `${f.hours} hrs/day · ${formatINR(f.fee)}/month` }))} />
          <Input label="Monthly discount (₹)" type="number" value={disc} onChange={(e) => setDisc(e.target.value)} />
          <Input label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input label="Net monthly fee" value={formatINR(net)} readOnly />
        </Section>

        <div className={s.btnRow} style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => go(existing ? `student/${existing.id}` : 'students')}>Cancel</Button>
          <Button size="sm" block={false} onClick={submit}>{existing ? 'Save changes' : 'Confirm admission'}</Button>
        </div>
      </div>
    </>
  );
}
