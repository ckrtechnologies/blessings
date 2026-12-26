import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { IconArrowLeft, IconFileTypePdf, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatINR, formatIntakeStatus } from '@shared/utils/format';
import { computeProrataFee, useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { useGetEnquiryIntakeQuery } from '../../../store/deskApi';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import { INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'FD-15', title: 'New Admission', path: 'admission', section: 'Students', navId: 'FD-02', states: ['default'] };

export default function FD15Admission() {
  const { '*': id } = useParams();
  const { pathname } = useLocation();
  const go = useGo();
  const toast = useToast();
  const { enquiries, students, intakes, intakeStatus, therapists, specialities, feeSlabs, admitStudent, updateStudent, deleteStudent, uploadIntakeReport } = useProtoStore();

  const isEdit = pathname.includes('/student-edit');
  const existing = useMemo(() => (isEdit && id ? students.find((x) => x.id === id) : null), [isEdit, id, students]);
  const enq = useMemo(() => (!isEdit && id ? enquiries.find((x) => x.id === id) : null), [isEdit, enquiries, id]);
  const { data: liveIntake } = useGetEnquiryIntakeQuery(id, { skip: isEdit || !id });
  const savedIntake = liveIntake || (enq ? (intakes[enq.id] || {}) : {});
  const activeTherapies = useMemo(() => specialities.filter((t) => t.active !== false), [specialities]);
  const activeTherapists = useMemo(() => therapists.filter((t) => t.status !== 'Inactive'), [therapists]);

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
  const [reportUrl, setReportUrl] = useState(existing?.reportUrl || (typeof savedIntake.file === 'string' ? savedIntake.file : '') || '');
  const [uploadingReport, setUploadingReport] = useState(false);
  const [consent, setConsent] = useState(true);
  const [rows, setRows] = useState(() => (existing?.therapies?.length ? existing.therapies.map((x) => ({ ...x })) : [{ t: activeTherapies[0]?.id || 'speech', th: activeTherapists[0]?.id || therapists[0]?.id || '' }]));
  const [slab, setSlab] = useState(existing?.hours || 1);
  const [disc, setDisc] = useState(existing?.discount || 0);
  const [startDate, setStartDate] = useState(() => existing?.since || new Date().toISOString().slice(0, 10));
  const [savedAdm, setSavedAdm] = useState(null);
  const [savedTempPwd, setSavedTempPwd] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isEdit || (!enq && !liveIntake)) return;
    const cap = (v, fb) => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1).toLowerCase() : fb);
    const ind = liveIntake || {};
    const c = ind.child || {};
    const f = ind.father || {};
    const m = ind.mother || {};
    setChild((prev) => ({
      ...prev,
      name: c.name || enq?.child || prev.name,
      age: String(c.age ?? enq?.age ?? prev.age ?? 4),
      gender: cap(c.gender, prev.gender),
      place: c.place || prev.place,
      weight: c.weightKg != null ? String(c.weightKg) : prev.weight,
      height: c.heightCm != null ? String(c.heightCm) : prev.height,
      diagnosis: c.diagnosis || enq?.concern || prev.diagnosis,
      aadhaar: c.aadhaarLast4 || prev.aadhaar,
      address: c.place || prev.address,
    }));
    if (Array.isArray(ind.issues)) setYes(ind.issues);
    if (ind.foodAllergyDetails) setAllergyNote(ind.foodAllergyDetails);
    if (ind.medicines) setMedicines(ind.medicines);
    if (ind.reportUrl) setReportUrl(ind.reportUrl);
    setFather((prev) => ({
      ...prev,
      name: f.name || prev.name,
      age: f.age != null ? String(f.age) : prev.age,
      occ: f.occupation || prev.occ,
      place: f.place || prev.place,
      phone: f.mobile || prev.phone,
      aadhaar: f.aadhaarLast4 || prev.aadhaar,
    }));
    const mPhone = m.mobile || (enq?.phone ? enq.phone.replace('+91 ', '') : '');
    setMother((prev) => ({
      ...prev,
      name: m.name || enq?.parent || prev.name,
      age: m.age != null ? String(m.age) : prev.age,
      occ: m.occupation || prev.occ,
      place: m.place || prev.place,
      phone: mPhone || prev.phone,
      aadhaar: m.aadhaarLast4 || prev.aadhaar,
    }));
    setLogin((prev) => ({
      ...prev,
      phone: prev.phone || mPhone,
    }));
  }, [isEdit, enq, liveIntake]);

  useEffect(() => {
    if (!existing) return;
    const cap = (v, fb) => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1).toLowerCase() : fb);
    setChild({
      avatar: existing.avatar || 'c01',
      name: existing.name || '',
      dob: existing.dob || '2021-03-14',
      age: String(existing.age || 4),
      gender: cap(existing.gender, 'Boy'),
      place: existing.area || 'Karnal',
      weight: existing.weight || '',
      height: existing.height || '',
      diagnosis: existing.concern || '',
      aadhaar: existing.aadhaar || '',
      address: existing.address || '',
    });
    setYes(existing.conditions || []);
    setAllergyNote(existing.allergyNote || '');
    setMedicines(existing.medicines || 'None');
    setFather({
      name: existing.father?.name || '',
      age: existing.father?.age || '',
      occ: existing.father?.occ || existing.father?.occupation || '',
      place: existing.father?.place || 'Karnal',
      phone: existing.father?.phone || existing.father?.mobile || '',
      aadhaar: existing.father?.aadhaar || existing.father?.aadhaarLast4 || '',
    });
    setMother({
      name: existing.mother?.name || '',
      age: existing.mother?.age || '',
      occ: existing.mother?.occ || existing.mother?.occupation || '',
      place: existing.mother?.place || 'Karnal',
      phone: existing.mother?.phone || existing.mother?.mobile || (existing.phone ? existing.phone.replace('+91 ', '') : ''),
      aadhaar: existing.mother?.aadhaar || existing.mother?.aadhaarLast4 || '',
    });
    setLogin({
      relation: cap(existing.relation, 'Mother'),
      phone: existing.phone ? existing.phone.replace('+91 ', '') : '',
      email: existing.email || '',
    });
    setStatus(existing.status || 'Active');
    setRows(existing.therapies?.length ? existing.therapies.map((x) => ({ ...x })) : [{ t: activeTherapies[0]?.id || '', th: therapists[0]?.id || '' }]);
    setSlab(existing.hours || 1);
    setDisc(existing.discount || 0);
    setReportUrl(existing.reportUrl || '');
    setStartDate(existing.since || new Date().toISOString().slice(0, 10));
  }, [existing]);

  const slabOptions = useMemo(() => {
    if (!feeSlabs.length) return [];
    const byH = new Map(feeSlabs.map((x) => [Number(x.hours), Number(x.fee || 0)]));
    const unitFee = byH.get(1) || Number(feeSlabs[0]?.fee || 0);
    const steps = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6];
    return steps.map((h) => ({
      hours: h,
      fee: byH.has(h) ? byH.get(h) : Math.round(unitFee * h),
    }));
  }, [feeSlabs]);
  const fee = (slabOptions.find((x) => Number(x.hours) === Number(slab)) || slabOptions[0] || { fee: 0 }).fee;
  const netFee = Math.max(0, fee - (Number(disc) || 0));
  const firstMonthFee = computeProrataFee(fee, disc, startDate);

  const errors = useMemo(() => {
    const e = {};
    const cleanMob = (v) => String(v || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const todayIso = new Date().toISOString().slice(0, 10);
    if (!child.name.trim() || child.name.trim().length < 2) e.childName = 'Child name must be at least 2 characters';
    if (!child.dob || !/^\d{4}-\d{2}-\d{2}$/.test(child.dob)) e.dob = 'Date of birth is required';
    else if (child.dob > todayIso) e.dob = 'Date of birth cannot be in the future';
    if (!String(child.age).trim() || Number(child.age) < 1 || Number(child.age) > 25) e.age = 'Age must be between 1 and 25 yrs';
    if (!child.gender) e.gender = 'Gender is required';
    if (String(child.weight || '').trim() && !(Number(child.weight) > 0)) e.weight = 'Enter a positive weight (kg)';
    if (String(child.height || '').trim() && !(Number(child.height) > 0)) e.height = 'Enter a positive height (cm)';
    if (String(child.aadhaar || '').trim() && !/^\d{4}$/.test(String(child.aadhaar).trim())) e.aadhaar = 'Enter exactly 4 digits';
    if (String(father.age || '').trim() && (Number(father.age) < 18 || Number(father.age) > 100)) e.fatherAge = 'Age must be 18–100';
    if (String(father.phone || '').trim() && !/^[6-9]\d{9}$/.test(cleanMob(father.phone))) e.fatherPhone = 'Enter a valid 10-digit mobile';
    if (String(father.aadhaar || '').trim() && !/^\d{4}$/.test(String(father.aadhaar).trim())) e.fatherAadhaar = 'Enter exactly 4 digits';
    if (String(mother.age || '').trim() && (Number(mother.age) < 18 || Number(mother.age) > 100)) e.motherAge = 'Age must be 18–100';
    if (String(mother.phone || '').trim() && !/^[6-9]\d{9}$/.test(cleanMob(mother.phone))) e.motherPhone = 'Enter a valid 10-digit mobile';
    if (String(mother.aadhaar || '').trim() && !/^\d{4}$/.test(String(mother.aadhaar).trim())) e.motherAadhaar = 'Enter exactly 4 digits';
    if (!login.relation) e.relation = 'Login relation is required';
    const lm = cleanMob(login.phone || mother.phone);
    if (!lm) e.loginPhone = 'Parent login mobile is required';
    else if (!/^[6-9]\d{9}$/.test(lm)) e.loginPhone = 'Enter a valid 10-digit Indian mobile';
    if (String(login.email || '').trim() && !/^\S+@\S+\.\S+$/.test(String(login.email).trim())) e.email = 'Enter a valid email address';
    if (!consent) e.consent = 'Parent consent declaration is required';
    if (!startDate) e.startDate = 'Start date is required';
    if (fee > 0 && String(disc).trim() !== '' && (Number(disc) < 0 || Number(disc) > fee)) {
      e.discount = `Discount must be between ₹0 and ₹${fee.toLocaleString('en-IN')}`;
    }
    const validRows = rows.filter((r) => r.t && r.th);
    if (!validRows.length) e.therapies = 'Select at least one therapy and teacher';
    else {
      const seen = new Set();
      for (const r of validRows) {
        const k = `${r.t}|${r.th}`;
        if (seen.has(k)) {
          e.therapies = 'Duplicate therapy & teacher pair';
          break;
        }
        seen.add(k);
      }
    }
    return e;
  }, [child, father, mother, login.relation, login.phone, login.email, consent, startDate, rows, disc, fee]);

  const missingCount = Object.keys(errors).length;

  const save = async () => {
    setShowErrors(true);
    if (missingCount > 0) {
      toast.error(`Please fix ${missingCount} validation error${missingCount > 1 ? 's' : ''} marked in red`);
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
      reportUrl: reportUrl || null,
      since: startDate,
      startDate,
      status,
    };
    setSaving(true);
    try {
      if (existing) {
        await updateStudent(existing.id, payload);
        toast(`Updated student ${child.name}`);
        go(`student/${existing.id}`);
        return;
      }
      const res = await admitStudent({ ...payload, withMeta: true });
      const admCode = typeof res === 'object' ? res.admissionNo : res;
      setSavedTempPwd(typeof res === 'object' ? (res.tempPassword || '') : '');
      setSavedAdm(admCode);
      toast(`Admission saved as ${admCode}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to complete admission'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!existing || deleting) return;
    setDeleting(true);
    try {
      await deleteStudent(existing.id);
      setDeleteOpen(false);
      toast(`Deleted student ${existing.name}`);
      go('students');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete student'));
    } finally {
      setDeleting(false);
    }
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
          Pre-filled from enquiry <b>{enq.code || enq.child}</b> ({enq.child}) · Questionnaire status: <b>{formatIntakeStatus(intakeStatus[enq.id])}</b>. Review and complete the plan below.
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
        <Input
          label="Date of birth *"
          type="date"
          value={child.dob}
          onChange={(e) => {
            const nextDob = e.target.value;
            let nextAge = child.age;
            if (/^\d{4}-\d{2}-\d{2}$/.test(nextDob)) {
              const [y, m, d] = nextDob.split('-').map(Number);
              const now = new Date();
              let yrs = now.getFullYear() - y;
              if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) yrs -= 1;
              nextAge = String(Math.max(1, yrs));
            }
            setChild((c) => ({ ...c, dob: nextDob, age: nextAge }));
          }}
          error={errors.dob}
        />
        <Input label="Age (yrs) *" type="number" value={child.age} onChange={(e) => setChild((c) => ({ ...c, age: e.target.value }))} error={errors.age} />
        <SearchSelect label="Gender *" value={child.gender} onChange={(v) => setChild((c) => ({ ...c, gender: v }))} options={['Boy', 'Girl', 'Other'].map((g) => ({ value: g, label: g }))} />
        <Input label="Place / Area" value={child.place} onChange={(e) => setChild((c) => ({ ...c, place: e.target.value }))} />
        <Input label="Weight" value={child.weight} onChange={(e) => setChild((c) => ({ ...c, weight: e.target.value }))} placeholder="kg" error={errors.weight} />
        <Input label="Height" value={child.height} onChange={(e) => setChild((c) => ({ ...c, height: e.target.value }))} placeholder="cm" error={errors.height} />
        <Input label="Diagnosis / Concern" value={child.diagnosis} onChange={(e) => setChild((c) => ({ ...c, diagnosis: e.target.value }))} />
        <Input label="Child's Aadhaar (last 4 digits)" maxLength={4} value={child.aadhaar} onChange={(e) => setChild((c) => ({ ...c, aadhaar: e.target.value }))} hint="Only the last 4 digits are stored" error={errors.aadhaar} />
        <Full><Input label="Full address" value={child.address} onChange={(e) => setChild((c) => ({ ...c, address: e.target.value }))} placeholder="House no., Sector / Street, City" /></Full>
      </Section>

      <Section title="2. Issues (yes / no)" desc="Tap to toggle. Yes items show to teachers; Fits, Seizures and Food Allergy show as alerts.">
        <Full><div className={s.chipWrap}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={yes.includes(c)} onClick={() => setYes(yes.includes(c) ? yes.filter((x) => x !== c) : [...yes, c])}>{c}{yes.includes(c) ? ' · Yes' : ''}</Chip>)}</div></Full>
        <Input label="Food allergy details" value={allergyNote} onChange={(e) => setAllergyNote(e.target.value)} placeholder="If Food Allergy is Yes" />
        <Input label="On-going medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
        <Full>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <label className={s.upload} style={{ cursor: uploadingReport ? 'wait' : 'pointer' }}>
              <IconFileTypePdf size={22} />
              <span>{uploadingReport ? 'Uploading…' : reportUrl ? 'Replace diagnosis report (PDF / Image)' : 'Attach diagnosis report (PDF / Image)'}</span>
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                hidden
                disabled={uploadingReport}
                onChange={(ev) => {
                  const picked = ev.target.files?.[0];
                  if (!picked) return;
                  if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(picked.type)) {
                    toast.error('Select a PDF, PNG, JPEG, or WEBP file');
                    return;
                  }
                  if (picked.size > 10 * 1024 * 1024) {
                    toast.error('File must be 10 MB or smaller');
                    return;
                  }
                  setUploadingReport(true);
                  const reader = new FileReader();
                  reader.onload = async () => {
                    try {
                      const targetId = existing?.enquiryId || existing?.id || enq?.id || 'student';
                      const res = await uploadIntakeReport(targetId, { fileName: picked.name, dataUrl: String(reader.result) });
                      setReportUrl(res.url || '');
                      toast(`Uploaded ${res.fileName}`);
                    } catch (err) {
                      toast.error(getApiErrorMessage(err, 'Unable to upload report'));
                    } finally {
                      setUploadingReport(false);
                    }
                  };
                  reader.readAsDataURL(picked);
                }}
              />
            </label>
            {reportUrl && (
              <a
                href={`${(import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '')}${reportUrl}`}
                target="_blank"
                rel="noreferrer"
                className={s.link}
              >
                View attached report
              </a>
            )}
          </div>
        </Full>
      </Section>

      <Section title="3. Father">
        <Input label="Father's name" value={father.name} onChange={(e) => setFather((x) => ({ ...x, name: e.target.value }))} />
        <Input label="Age" type="number" value={father.age} onChange={(e) => setFather((x) => ({ ...x, age: e.target.value }))} error={errors.fatherAge} />
        <Input label="Occupation" value={father.occ} onChange={(e) => setFather((x) => ({ ...x, occ: e.target.value }))} />
        <Input label="Place" value={father.place} onChange={(e) => setFather((x) => ({ ...x, place: e.target.value }))} />
        <Input label="Contact number" prefix="+91" value={father.phone} onChange={(e) => setFather((x) => ({ ...x, phone: e.target.value }))} error={errors.fatherPhone} />
        <Input label="Aadhaar (last 4 digits)" maxLength={4} value={father.aadhaar} onChange={(e) => setFather((x) => ({ ...x, aadhaar: e.target.value }))} error={errors.fatherAadhaar} />
      </Section>

      <Section title="4. Mother">
        <Input label="Mother's name" value={mother.name} onChange={(e) => setMother((x) => ({ ...x, name: e.target.value }))} />
        <Input label="Age" type="number" value={mother.age} onChange={(e) => setMother((x) => ({ ...x, age: e.target.value }))} error={errors.motherAge} />
        <Input label="Occupation" value={mother.occ} onChange={(e) => setMother((x) => ({ ...x, occ: e.target.value }))} />
        <Input label="Place" value={mother.place} onChange={(e) => setMother((x) => ({ ...x, place: e.target.value }))} />
        <Input label="Contact number" prefix="+91" value={mother.phone} onChange={(e) => setMother((x) => ({ ...x, phone: e.target.value }))} error={errors.motherPhone} />
        <Input label="Aadhaar (last 4 digits)" maxLength={4} value={mother.aadhaar} onChange={(e) => setMother((x) => ({ ...x, aadhaar: e.target.value }))} error={errors.motherAadhaar} />
      </Section>

      <Section title="5. Parent app login" desc="This mobile number becomes the parent's login. A temporary password is generated.">
        <SearchSelect label="Login for *" value={login.relation} onChange={(v) => setLogin((x) => ({ ...x, relation: v }))} options={['Mother', 'Father', 'Guardian'].map((r) => ({ value: r, label: r }))} />
        <Input label="Login mobile *" prefix="+91" value={login.phone} onChange={(e) => setLogin((x) => ({ ...x, phone: e.target.value }))} error={errors.loginPhone} />
        <Input label="Email (optional)" value={login.email} onChange={(e) => setLogin((x) => ({ ...x, email: e.target.value }))} error={errors.email} />
        {existing && <SearchSelect label="Student status" value={status} onChange={setStatus} options={['Active', 'Paused', 'Discharged'].map((st) => ({ value: st, label: st }))} />}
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
                options={activeTherapists.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))}
              />
              <button type="button" className={s.iconBtn} onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length === 1} aria-label="Remove therapy"><IconTrash size={18} /></button>
            </div>
          ))}
        </Full>
        <Full><Button size="sm" block={false} variant="secondary" onClick={() => setRows([...rows, { t: activeTherapies[1]?.id || activeTherapies[0].id, th: activeTherapists[1]?.id || activeTherapists[0]?.id || '' }])}><IconPlus size={16} />Add therapy</Button></Full>
        {errors.therapies && <Full><span style={{ color: '#dc2626', fontSize: 13, fontWeight: 600 }}>{errors.therapies}</span></Full>}
      </Section>

      <Section title="8. Fee plan" desc={existing ? 'Hour slab, monthly discount, and start date. Already-raised/paid invoices stay locked; plan changes apply from the next billing cycle.' : "Hour slab from the centre's rate card (hours per day, charged monthly)."}>
        <SearchSelect
          label="Hours per day *"
          value={slab}
          onChange={(v) => setSlab(Number(v))}
          options={slabOptions.map((x) => ({ value: x.hours, label: `${x.hours} hrs/day · ${formatINR(x.fee)}/month` }))}
        />
        <Input
          label="Discount per month (₹)"
          type="number"
          min={0}
          max={fee}
          value={disc}
          onChange={(e) => setDisc(e.target.value)}
          error={errors.discount}
        />
        <Input
          label="Admission / Start date *"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          error={errors.startDate}
        />
        <Input label="Monthly fee after discount" value={formatINR(netFee)} readOnly />
        {!existing && firstMonthFee.isProrata && (
          <Input label={`First month pro-rata (${firstMonthFee.billDays}/${firstMonthFee.daysInMonth} days)`} value={formatINR(firstMonthFee.net)} readOnly />
        )}
      </Section>

      <div className={s.sticky}>
        {existing && (
          <Button size="sm" block={false} variant="danger" disabled={saving || deleting} onClick={() => setDeleteOpen(true)}>
            <IconTrash size={15} />Delete student
          </Button>
        )}
        <Button size="sm" block={false} variant="outline" disabled={saving} onClick={() => go(existing ? `student/${existing.id}` : enq ? 'enquiries' : 'students')}>Cancel</Button>
        <Button size="sm" block={false} disabled={saving} onClick={save}>{saving ? 'Saving…' : existing ? 'Save changes' : 'Save admission'}</Button>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title={existing ? `Delete student · ${existing.name}` : 'Delete student'}
        width="sm"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" disabled={deleting} onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button size="sm" block={false} variant="danger" disabled={deleting} onClick={confirmDelete}>{deleting ? 'Deleting…' : 'Delete student'}</Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 14, color: 'var(--color-text-secondary)' }}>
          This will permanently remove <b>{existing?.name}</b> ({existing?.adm}), their intake record, enrolments, and scheduled sessions. Students with recorded payments cannot be deleted (set status to Discharged instead).
        </p>
      </Modal>

      <Modal open={!!savedAdm} onClose={() => { setSavedAdm(null); go('students'); }} title="Admission saved" width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => { setSavedAdm(null); go('sessions'); }}>Book sessions</Button><Button size="sm" block={false} onClick={() => { setSavedAdm(null); go('students'); }}>Go to students</Button></>}>
        <div className={s.kv}>Admission no.<b>{savedAdm}</b></div>
        {firstMonthFee.isProrata && <div className={s.kv}>First month ({firstMonthFee.billDays}/{firstMonthFee.daysInMonth} days)<b>{formatINR(firstMonthFee.net)}</b></div>}
        <div className={s.kv}>Monthly fee (due 1st)<b>{formatINR(netFee)}</b></div>
        <div className={s.kv}>Parent login<b>+91 {login.phone || mother.phone}</b></div>
        <div className={s.kv}>Temporary password<b>{savedTempPwd || 'Generated & sent'}</b></div>
      </Modal>
    </>
  );
}
