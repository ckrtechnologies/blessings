import { useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { IconArrowLeft, IconFileTypePdf, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatINR } from '@shared/utils/format';
import { computeProrataFee, useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import { feeSlabs, INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'FD-15', title: 'New Admission', path: 'admission', section: 'Students', navId: 'FD-02', states: ['default'] };

export default function FD15Admission() {
  const { '*': id } = useParams();
  const { pathname } = useLocation();
  const go = useGo();
  const toast = useToast();
  const { enquiries, students, intakes, intakeStatus, therapists, specialities, admitStudent, updateStudent } = useProtoStore();

  const isEdit = pathname.includes('/student-edit');
  const existing = useMemo(() => (isEdit && id ? students.find((x) => x.id === id) : null), [isEdit, id, students]);
  const enq = useMemo(() => (!isEdit && id ? enquiries.find((x) => x.id === id) : null), [isEdit, enquiries, id]);
  const savedIntake = enq ? (intakes[enq.id] || {}) : {};
  const activeTherapies = useMemo(() => specialities.filter((t) => t.active !== false), [specialities]);

  const [child, setChild] = useState(() => ({
    avatar: existing?.avatar || 'c01',
    name: existing?.name || savedIntake.name || enq?.child || '',
    dob: existing?.dob || '2021-03-14',
    age: existing ? String(existing.age || 4) : (savedIntake.age || String(enq?.age || 4)),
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
  const [father, setFather] = useState(() => ({
    name: existing?.father?.name || savedIntake.fatherName || '',
    age: existing?.father?.age || '',
    occ: existing?.father?.occ || savedIntake.fatherOcc || '',
    place: existing?.father?.place || 'Karnal',
    phone: existing?.father?.phone || savedIntake.fatherPhone || '',
    aadhaar: existing?.father?.aadhaar || savedIntake.fatherAadhaar || '',
  }));
  const [mother, setMother] = useState(() => ({
    name: existing?.mother?.name || (existing?.relation === 'Mother' ? existing?.parent : '') || savedIntake.motherName || enq?.parent || '',
    age: existing?.mother?.age || '',
    occ: existing?.mother?.occ || savedIntake.motherOcc || '',
    place: existing?.mother?.place || 'Karnal',
    phone: existing?.mother?.phone || (existing?.phone ? existing.phone.replace('+91 ', '') : '') || savedIntake.motherPhone || (enq?.phone ? enq.phone.replace('+91 ', '') : ''),
    aadhaar: existing?.mother?.aadhaar || savedIntake.motherAadhaar || '',
  }));
  const [login, setLogin] = useState(() => ({
    relation: existing?.relation || 'Mother',
    phone: (existing?.phone ? existing.phone.replace('+91 ', '') : '') || savedIntake.motherPhone || (enq?.phone ? enq.phone.replace('+91 ', '') : ''),
    email: existing?.email || '',
  }));
  const [status, setStatus] = useState(existing?.status || 'Active');
  const [consent, setConsent] = useState(true);
  const [rows, setRows] = useState(() => (existing?.therapies?.length ? existing.therapies.map((x) => ({ ...x })) : [{ t: activeTherapies[0]?.id || 'speech', th: therapists[0]?.id || '' }]));
  const [slab, setSlab] = useState(existing?.hours || 1);
  const [disc, setDisc] = useState(existing?.discount || 0);
  const [startDate, setStartDate] = useState(() => existing?.since || new Date().toISOString().slice(0, 10));
  const [savedAdm, setSavedAdm] = useState(null);
  const [showErrors, setShowErrors] = useState(false);

  const fee = (feeSlabs.find((x) => x.hours === slab) || feeSlabs[0]).fee;
  const netFee = Math.max(0, fee - (Number(disc) || 0));
  const firstMonthFee = computeProrataFee(fee, disc, startDate);

  const errors = useMemo(() => {
    const e = {};
    if (!child.name.trim()) e.childName = 'Child name is required';
    if (!child.dob) e.dob = 'Date of birth is required';
    if (!String(child.age).trim() || Number(child.age) <= 0) e.age = 'Age is required';
    if (!child.gender) e.gender = 'Gender is required';
    if (!(login.phone || mother.phone).trim()) e.loginPhone = 'Parent login mobile is required';
    if (!consent) e.consent = 'Parent consent declaration is required';
    if (!startDate) e.startDate = 'Start date is required';
    return e;
  }, [child, login.phone, mother.phone, consent, startDate]);

  const missingCount = Object.keys(errors).length;

  const save = () => {
    setShowErrors(true);
    if (missingCount > 0) {
      toast(`Please fill ${missingCount} mandatory field${missingCount > 1 ? 's' : ''} marked in red`);
      return;
    }
    const payload = {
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
      parent: login.relation === 'Father' ? (father.name || mother.name || 'Parent') : (mother.name || father.name || 'Parent'),
      relation: login.relation,
      phone: (login.phone || mother.phone).startsWith('+91') ? (login.phone || mother.phone) : `+91 ${(login.phone || mother.phone).trim()}`,
      email: login.email,
      area: child.place,
      address: child.address,
      father,
      mother,
      hours: slab,
      discount: Number(disc) || 0,
      therapies: rows,
      conditions: yes,
      alerts: yes.filter((c) => ['Fits', 'Seizures', 'Food Allergy'].includes(c)),
      allergyNote,
      medicines,
      since: startDate,
      startDate,
      status,
    };
    if (existing) {
      updateStudent(existing.id, payload);
      toast(`Updated student ${child.name}`);
      go(`student/${existing.id}`);
      return;
    }
    const admCode = admitStudent(payload);
    setSavedAdm(admCode);
    toast(`Admission saved as ${admCode}`);
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={existing ? ['Students', existing.name, 'Edit'] : ['Students', 'New admission']}
        title={existing ? `Edit student · ${existing.name}` : 'New admission'}
        desc={existing ? `${existing.adm} · Update child details, therapies, teachers, and fee plan.` : "Registers the child from the questionnaire, sets therapies, teachers and fee plan, and creates the parent's app login."}
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go(existing ? `student/${existing.id}` : enq ? 'enquiries' : 'students')}><IconArrowLeft size={16} />Back</Button>}
      />

      {enq && (
        <div className={s.banner}>
          Pre-filled from enquiry <b>{enq.id}</b> ({enq.child}) · Questionnaire status: <b>{intakeStatus[enq.id] || 'Not started'}</b>. Review and complete the plan below.
        </div>
      )}

      {showErrors && missingCount > 0 && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
          {missingCount} mandatory field{missingCount > 1 ? 's are' : ' is'} missing: {Object.values(errors).join(' · ')}
        </div>
      )}

      <Section title="1. Child information" desc="Pre-filled from the paper questionnaire. Edit anything that changed.">
        <AvatarPicker role="student" name={child.name} value={child.avatar} onChange={(v) => setChild((c) => ({ ...c, avatar: v }))} />
        <Input label="Child's full name *" value={child.name} onChange={(e) => setChild((c) => ({ ...c, name: e.target.value }))} placeholder="e.g. Advik Rana" error={errors.childName} />
        <Input label="Date of birth *" type="date" value={child.dob} onChange={(e) => setChild((c) => ({ ...c, dob: e.target.value }))} error={errors.dob} />
        <Input label="Age (yrs) *" type="number" value={child.age} onChange={(e) => setChild((c) => ({ ...c, age: e.target.value }))} error={errors.age} />
        <SearchSelect label="Gender *" value={child.gender} onChange={(v) => setChild((c) => ({ ...c, gender: v }))} options={['Boy', 'Girl', 'Other'].map((g) => ({ value: g, label: g }))} />
        <Input label="Place / Area" value={child.place} onChange={(e) => setChild((c) => ({ ...c, place: e.target.value }))} />
        <Input label="Weight" value={child.weight} onChange={(e) => setChild((c) => ({ ...c, weight: e.target.value }))} placeholder="kg" />
        <Input label="Height" value={child.height} onChange={(e) => setChild((c) => ({ ...c, height: e.target.value }))} placeholder="cm" />
        <Input label="Diagnosis / Concern" value={child.diagnosis} onChange={(e) => setChild((c) => ({ ...c, diagnosis: e.target.value }))} />
        <Input label="Child's Aadhaar (last 4 digits)" maxLength={4} value={child.aadhaar} onChange={(e) => setChild((c) => ({ ...c, aadhaar: e.target.value }))} hint="Only the last 4 digits are stored" />
        <Full><Input label="Full address" value={child.address} onChange={(e) => setChild((c) => ({ ...c, address: e.target.value }))} placeholder="House no., Sector / Street, City" /></Full>
      </Section>

      <Section title="2. Issues (yes / no)" desc="Tap to toggle. Yes items show to teachers; Fits, Seizures and Food Allergy show as alerts.">
        <Full><div className={s.chipWrap}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={yes.includes(c)} onClick={() => setYes(yes.includes(c) ? yes.filter((x) => x !== c) : [...yes, c])}>{c}{yes.includes(c) ? ' · Yes' : ''}</Chip>)}</div></Full>
        <Input label="Food allergy details" value={allergyNote} onChange={(e) => setAllergyNote(e.target.value)} placeholder="If Food Allergy is Yes" />
        <Input label="On-going medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
        {savedIntake.file && <Full><span className={s.upload}><IconFileTypePdf size={22} /><span>Diagnosis report attached from questionnaire</span></span></Full>}
      </Section>

      <Section title="3. Father">
        <Input label="Father's name" value={father.name} onChange={(e) => setFather((x) => ({ ...x, name: e.target.value }))} />
        <Input label="Age" type="number" value={father.age} onChange={(e) => setFather((x) => ({ ...x, age: e.target.value }))} />
        <Input label="Occupation" value={father.occ} onChange={(e) => setFather((x) => ({ ...x, occ: e.target.value }))} />
        <Input label="Place" value={father.place} onChange={(e) => setFather((x) => ({ ...x, place: e.target.value }))} />
        <Input label="Contact number" prefix="+91" value={father.phone} onChange={(e) => setFather((x) => ({ ...x, phone: e.target.value }))} />
        <Input label="Aadhaar (last 4 digits)" maxLength={4} value={father.aadhaar} onChange={(e) => setFather((x) => ({ ...x, aadhaar: e.target.value }))} />
      </Section>

      <Section title="4. Mother">
        <Input label="Mother's name" value={mother.name} onChange={(e) => setMother((x) => ({ ...x, name: e.target.value }))} />
        <Input label="Age" type="number" value={mother.age} onChange={(e) => setMother((x) => ({ ...x, age: e.target.value }))} />
        <Input label="Occupation" value={mother.occ} onChange={(e) => setMother((x) => ({ ...x, occ: e.target.value }))} />
        <Input label="Place" value={mother.place} onChange={(e) => setMother((x) => ({ ...x, place: e.target.value }))} />
        <Input label="Contact number" prefix="+91" value={mother.phone} onChange={(e) => setMother((x) => ({ ...x, phone: e.target.value }))} />
        <Input label="Aadhaar (last 4 digits)" maxLength={4} value={mother.aadhaar} onChange={(e) => setMother((x) => ({ ...x, aadhaar: e.target.value }))} />
      </Section>

      <Section title="5. Parent app login" desc="This mobile number becomes the parent's login. A temporary password is generated.">
        <SearchSelect label="Login for *" value={login.relation} onChange={(v) => setLogin((x) => ({ ...x, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
        <Input label="Login mobile *" prefix="+91" value={login.phone} onChange={(e) => setLogin((x) => ({ ...x, phone: e.target.value }))} error={errors.loginPhone} />
        <Input label="Email (optional)" value={login.email} onChange={(e) => setLogin((x) => ({ ...x, email: e.target.value }))} />
        {existing && <SearchSelect label="Student status" value={status} onChange={setStatus} options={['Active', 'Paused'].map((st) => ({ value: st, label: st }))} />}
      </Section>

      <Section title="6. Declaration & consent">
        <Full>
          <label className={s.check} style={errors.consent ? { borderColor: '#dc2626', background: '#fef2f2', color: '#b91c1c' } : undefined}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Parent declared the information is correct and agreed to the centre storing it (paper form typed by Front Desk). *
          </label>
        </Full>
      </Section>

      <Section title="7. Therapies & teachers" desc="A child can take more than one therapy, each with its own teacher.">
        <Full>
          {rows.map((r, i) => (
            <div key={i} className={s.therapyRow}>
              <SearchSelect
                label={`Therapy ${i + 1}`}
                value={r.t}
                onChange={(val) => setRows(rows.map((x, j) => (j === i ? { ...x, t: val } : x)))}
                options={activeTherapies.map((t) => ({ value: t.id, label: t.name }))}
              />
              <SearchSelect
                label="Teacher / Therapist"
                value={r.th}
                onChange={(val) => setRows(rows.map((x, j) => (j === i ? { ...x, th: val } : x)))}
                options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))}
              />
              <button type="button" className={s.iconBtn} onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length === 1} aria-label="Remove therapy"><IconTrash size={18} /></button>
            </div>
          ))}
        </Full>
        <Full><Button size="sm" block={false} variant="secondary" onClick={() => setRows([...rows, { t: activeTherapies[1]?.id || activeTherapies[0].id, th: therapists[1]?.id || therapists[0].id }])}><IconPlus size={16} />Add therapy</Button></Full>
      </Section>

      <Section title="8. Fee plan" desc={existing ? 'View-only for Front Desk. Already-raised/paid invoices stay locked; plan changes apply from the next billing cycle via Super Admin.' : "Hour slab from the centre's rate card (hours per day, charged monthly)."}>
        {existing ? (
          <>
            <Input label="Hours per day" value={`${slab} hrs/day · ${formatINR(fee)}/month`} readOnly />
            <Input label="Discount per month (₹)" value={formatINR(disc)} readOnly />
            <Input label="Admission / Start date" type="date" value={startDate} readOnly />
            <Input label="Monthly fee after discount" value={formatINR(netFee)} readOnly />
          </>
        ) : (
          <>
            <SearchSelect
              label="Hours per day *"
              value={slab}
              onChange={(v) => setSlab(Number(v))}
              options={feeSlabs.map((x) => ({ value: x.hours, label: `${x.hours} hrs/day · ${formatINR(x.fee)}/month` }))}
            />
            <Input label="Discount per month (₹)" type="number" value={disc} onChange={(e) => setDisc(Number(e.target.value) || 0)} />
            <Input label="Admission / Start date *" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} error={errors.startDate} />
            <Input label="Monthly fee (from 1st of next month)" value={formatINR(netFee)} readOnly />
            {firstMonthFee.isProrata && (
              <Input label={`First month pro-rata (${firstMonthFee.billDays}/${firstMonthFee.daysInMonth} days)`} value={formatINR(firstMonthFee.net)} readOnly />
            )}
          </>
        )}
      </Section>

      <div className={s.sticky}>
        <Button size="sm" block={false} variant="outline" onClick={() => go(existing ? `student/${existing.id}` : enq ? 'enquiries' : 'students')}>Cancel</Button>
        <Button size="sm" block={false} onClick={save}>{existing ? 'Save changes' : 'Save admission'}</Button>
      </div>

      <Modal open={!!savedAdm} onClose={() => { setSavedAdm(null); go('students'); }} title="Admission saved" width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => { setSavedAdm(null); go('sessions'); }}>Book sessions</Button><Button size="sm" block={false} onClick={() => { setSavedAdm(null); go('students'); }}>Go to students</Button></>}>
        <div className={s.kv}>Admission no.<b>{savedAdm}</b></div>
        {firstMonthFee.isProrata && <div className={s.kv}>First month ({firstMonthFee.billDays}/{firstMonthFee.daysInMonth} days)<b>{formatINR(firstMonthFee.net)}</b></div>}
        <div className={s.kv}>Monthly fee (due 1st)<b>{formatINR(netFee)}</b></div>
        <div className={s.kv}>Parent login<b>+91 {login.phone || mother.phone}</b></div>
        <div className={s.kv}>Temporary password<b>Blessings@26</b></div>
      </Modal>
    </>
  );
}
