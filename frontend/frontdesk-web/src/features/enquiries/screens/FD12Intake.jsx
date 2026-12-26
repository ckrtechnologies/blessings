import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconFileUpload, IconFileCheck, IconDeviceFloppy, IconUserPlus } from '@tabler/icons-react';
import { Badge, Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatIntakeStatus } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { useGetEnquiryIntakeQuery } from '../../../store/deskApi';
import { INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-12', title: 'Intake Questionnaire (Paper)', path: 'intake', section: 'Enquiries', navId: 'FD-03', states: ['default'] };

export default function FD12Intake() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { enquiries, students, intakeStatus, intakes, savePaperIntake, uploadIntakeReport } = useProtoStore();
  const reportInputRef = useRef(null);
  const [uploadingReport, setUploadingReport] = useState(false);
  const [reportMeta, setReportMeta] = useState(null);
  const e = enquiries.find((x) => x.id === id) || enquiries[0];
  const admittedStudent = e ? students.find((s) => s.enquiryId === e.id) : null;
  const isAlreadyAdmitted = e?.status === 'Converted' || !!admittedStudent;

  const saved = e ? (intakes[e.id] || {}) : {};
  const [form, setForm] = useState(() => ({
    name: saved.name || e?.child || '',
    age: saved.age || String(e?.age || ''),
    gender: saved.gender || 'Boy',
    place: saved.place || 'Model Town, Karnal',
    weight: saved.weight || '',
    height: saved.height || '',
    diagnosis: saved.diagnosis || e?.concern || '',
    aadhaar: saved.aadhaar || '',
    foodAllergyDetails: saved.foodAllergyDetails || '',
    medicines: saved.medicines || 'None',
    fatherName: saved.fatherName || '',
    fatherOcc: saved.fatherOcc || '',
    fatherPhone: saved.fatherPhone || '',
    fatherAadhaar: saved.fatherAadhaar || '',
    motherName: saved.motherName || e?.parent || '',
    motherOcc: saved.motherOcc || '',
    motherPhone: saved.motherPhone || (e?.phone ? e.phone.replace('+91 ', '') : ''),
    motherAadhaar: saved.motherAadhaar || '',
    date: saved.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
    time: saved.time || '11:00 am',
  }));
  const [yes, setYes] = useState(saved.conditions || []);
  const [file, setFile] = useState(saved.file || false);
  const [agree, setAgree] = useState(saved.agree !== undefined ? saved.agree : true);
  const [saving, setSaving] = useState(false);

  const isRecorded = ['filled_paper', 'submitted'].includes(intakeStatus[e?.id]);
  const { data: liveIntake } = useGetEnquiryIntakeQuery(e?.id, { skip: !e?.id || !isRecorded });

  useEffect(() => {
    if (!e) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || e.child || '',
      age: prev.age || String(e.age || ''),
      diagnosis: prev.diagnosis || e.concern || '',
      motherName: prev.motherName || e.parent || '',
      motherPhone: prev.motherPhone || (e.phone ? e.phone.replace('+91 ', '') : ''),
    }));
  }, [e]);

  useEffect(() => {
    const d = liveIntake?.dataJson || liveIntake?.data || liveIntake;
    if (!d || typeof d !== 'object' || (!d.childName && !d.child)) return;
    const c = d.child || {};
    const fmtGender = (g) => (g === 'girl' ? 'Girl' : g === 'other' ? 'Other' : 'Boy');
    const fmtOcc = (pObj) =>
      pObj?.age && pObj?.occupation ? `${pObj.age} · ${pObj.occupation}` : pObj?.occupation || '';
    const consentDt = d.consentAt ? new Date(d.consentAt) : null;
    const consentDate = consentDt
      ? consentDt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
      : '';
    const consentTime = consentDt
      ? consentDt
          .toLocaleTimeString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })
          .toLowerCase()
      : '';
    setForm((prev) => ({
      ...prev,
      name: d.childName || c.name || prev.name,
      age: (d.childAge ?? c.age) != null ? String(d.childAge ?? c.age) : prev.age,
      gender: fmtGender(d.gender || c.gender),
      place: d.place || c.place || prev.place,
      weight: (d.weightKg ?? c.weightKg) != null ? String(d.weightKg ?? c.weightKg) : prev.weight,
      height: (d.heightCm ?? c.heightCm) != null ? String(d.heightCm ?? c.heightCm) : prev.height,
      diagnosis: d.diagnosis || c.diagnosis || prev.diagnosis,
      aadhaar: d.childAadhaarLast4 || c.aadhaarLast4 || prev.aadhaar,
      foodAllergyDetails: d.foodAllergyDetails ?? prev.foodAllergyDetails,
      medicines: d.medicines ?? prev.medicines,
      fatherName: d.father?.name ?? prev.fatherName,
      fatherOcc: fmtOcc(d.father) || prev.fatherOcc,
      fatherPhone: d.father?.mobile ?? prev.fatherPhone,
      fatherAadhaar: d.father?.aadhaarLast4 ?? prev.fatherAadhaar,
      motherName: d.mother?.name ?? prev.motherName,
      motherOcc: fmtOcc(d.mother) || prev.motherOcc,
      motherPhone: d.mother?.mobile ?? prev.motherPhone,
      motherAadhaar: d.mother?.aadhaarLast4 ?? prev.motherAadhaar,
      date: consentDate || prev.date,
      time: consentTime || prev.time,
    }));
    if (Array.isArray(d.issues)) setYes(d.issues);
    if (d.reportUrl) setFile(d.reportUrl);
  }, [liveIntake]);

  if (!e) {
    return (
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries']}
        title="No enquiry selected"
        desc="Log an enquiry first, then open its questionnaire."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back to Enquiries</Button>}
      />
    );
  }

  const setField = (k) => (ev) => setForm((prev) => ({ ...prev, [k]: ev.target.value }));
  const flip = (c) => setYes(yes.includes(c) ? yes.filter((x) => x !== c) : [...yes, c]);

  const handleReportPick = (ev) => {
    const picked = ev.target.files?.[0];
    if (!picked || !e) return;
    if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(picked.type)) {
      toast('Select a PDF, PNG, JPEG, or WEBP file');
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      toast('File must be 10 MB or smaller');
      return;
    }
    setUploadingReport(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await uploadIntakeReport(e.id, {
          fileName: picked.name,
          dataUrl: String(reader.result),
        });
        setReportMeta(res);
        setFile(res.url || true);
        toast(`Uploaded ${res.fileName}`);
      } catch (err) {
        toast(err?.data?.error?.message || 'Unable to upload report');
      } finally {
        setUploadingReport(false);
      }
    };
    reader.readAsDataURL(picked);
    ev.target.value = '';
  };

  const handleSave = async (andAdmit = false) => {
    setSaving(true);
    try {
      await savePaperIntake(e.id, { ...form, conditions: yes, file: reportMeta?.url || file, agree });
      toast(isAlreadyAdmitted ? 'Questionnaire saved & synced to student profile' : "Questionnaire saved · pre-filled for admission & Manpreet Ma'am");
      if (andAdmit && !isAlreadyAdmitted) go(`admission/${e.id}`);
      else if (andAdmit && admittedStudent) go(`student/${admittedStudent.id}`);
      else go('enquiries');
    } catch (err) {
      const details = err?.data?.error?.details;
      const firstDetail = details && typeof details === 'object' ? Object.values(details)[0] : '';
      toast(firstDetail || err?.data?.error?.message || 'Unable to save questionnaire');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries', e.code || e.child]}
        title="General Questionnaire for Parents"
        desc={`${e.child} · ${e.age} yrs · ${e.parent} · ${e.phone}`}
        actions={<span className={p.btnRow}>
          <Badge>{formatIntakeStatus(intakeStatus[e.id])}</Badge>
          <Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back</Button>
          <Button size="sm" block={false} variant="secondary" disabled={!agree} onClick={() => handleSave(false)}><IconDeviceFloppy size={16} />Save</Button>
          {!isAlreadyAdmitted ? (
            <Button size="sm" block={false} disabled={!agree} onClick={() => handleSave(true)}><IconUserPlus size={16} />Save &amp; Admit</Button>
          ) : admittedStudent ? (
            <Button size="sm" block={false} onClick={() => handleSave(true)}>Save &amp; View Student</Button>
          ) : null}
        </span>}
      />
      <Section title="Child information">
        <Input label="Name *" value={form.name} onChange={setField('name')} />
        <Input label="Age *" type="number" value={form.age} onChange={setField('age')} />
        <SearchSelect label="Gender" value={form.gender} onChange={(v) => setForm((x) => ({ ...x, gender: v }))} options={['Boy', 'Girl', 'Other'].map((g) => ({ value: g, label: g }))} />
        <Input label="Place" value={form.place} onChange={setField('place')} />
        <Input label="Weight" placeholder="kg" value={form.weight} onChange={setField('weight')} />
        <Input label="Height" placeholder="cm" value={form.height} onChange={setField('height')} />
        <Input label="Diagnosis" value={form.diagnosis} onChange={setField('diagnosis')} />
        <Input label="Aadhaar (last 4 digits only)" inputMode="numeric" maxLength={4} value={form.aadhaar} onChange={setField('aadhaar')} placeholder="e.g. 4821" hint="We keep only the last 4 digits" />
      </Section>
      <Section title="Does the child have these issues?" desc="Tap each one that is a Yes on the paper form.">
        <Full><div className={d.days}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={yes.includes(c)} onClick={() => flip(c)}>{c}{yes.includes(c) ? ' · Yes' : ''}</Chip>)}</div></Full>
        {yes.includes('Food Allergy') && (
          <Full><Input label="Food allergy details" placeholder="e.g. Peanuts, dairy, gluten" value={form.foodAllergyDetails} onChange={setField('foodAllergyDetails')} /></Full>
        )}
      </Section>
      <Section title="On-going treatment">
        <Full><Input label="Medicines the child is taking" placeholder="Name, dose and timing · or None" value={form.medicines} onChange={setField('medicines')} /></Full>
      </Section>
      <Section title="Parents' information">
        <Input label="Father's name" value={form.fatherName} onChange={setField('fatherName')} />
        <Input label="Father's age · occupation" value={form.fatherOcc} onChange={setField('fatherOcc')} placeholder="e.g. 34 · Business" />
        <Input label="Father's contact" prefix="+91" value={form.fatherPhone} onChange={setField('fatherPhone')} />
        <Input label="Father's Aadhaar (last 4)" maxLength={4} value={form.fatherAadhaar} onChange={setField('fatherAadhaar')} placeholder="e.g. 1934" />
        <Input label="Mother's name" value={form.motherName} onChange={setField('motherName')} />
        <Input label="Mother's age · occupation" value={form.motherOcc} onChange={setField('motherOcc')} placeholder="e.g. 31 · Homemaker" />
        <Input label="Mother's contact" prefix="+91" value={form.motherPhone} onChange={setField('motherPhone')} />
        <Input label="Mother's Aadhaar (last 4)" maxLength={4} value={form.motherAadhaar} onChange={setField('motherAadhaar')} placeholder="e.g. 7310" />
      </Section>
      <Section title="Declaration & report">
        <Full>
          <input
            ref={reportInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            style={{ display: 'none' }}
            onChange={handleReportPick}
          />
          <button
            type="button"
            className={[p.upload, (reportMeta || file) ? d.okNote : ''].join(' ')}
            disabled={uploadingReport}
            onClick={() => reportInputRef.current?.click()}
          >
            {(reportMeta || file) ? <IconFileCheck size={22} /> : <IconFileUpload size={22} />}
            <span>
              {uploadingReport
                ? 'Uploading report to CDN…'
                : reportMeta
                  ? `${reportMeta.fileName} · uploaded`
                  : typeof file === 'string' && file.startsWith('/cdn/')
                    ? `${file.split('/').pop()} · uploaded`
                    : 'Attach diagnosis report (PDF or photo, up to 10 MB)'}
            </span>
          </button>
          {(reportMeta?.url || (typeof file === 'string' && file.startsWith('/cdn/'))) && (
            <div style={{ marginTop: 6 }}>
              <a
                href={`${(import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '')}${reportMeta?.url || file}`}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: 13, fontWeight: 600 }}
              >
                View uploaded report ↗
              </a>
            </div>
          )}
        </Full>
        <Full><label className={p.check}><input type="checkbox" checked={agree} onChange={(x) => setAgree(x.target.checked)} />{e.parent} has signed the declaration on the paper form (&ldquo;the above information given by me is correct&rdquo;) and agrees to the centre storing it.</label></Full>
        <Input label="Date" type="date" value={form.date} onChange={setField('date')} />
        <Input label="Time" value={form.time} onChange={setField('time')} />
      </Section>
    </>
  );
}
