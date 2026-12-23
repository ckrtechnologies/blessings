import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconFileUpload, IconFileCheck, IconDeviceFloppy, IconUserPlus } from '@tabler/icons-react';
import { Badge, Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-12', title: 'Intake Questionnaire (Paper)', path: 'intake', section: 'Enquiries', navId: 'FD-03', states: ['default'] };

export default function FD12Intake() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { enquiries, students, intakeStatus, intakes, savePaperIntake } = useProtoStore();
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
    medicines: saved.medicines || 'None',
    fatherName: saved.fatherName || '',
    fatherOcc: saved.fatherOcc || '',
    fatherPhone: saved.fatherPhone || '',
    fatherAadhaar: saved.fatherAadhaar || '',
    motherName: saved.motherName || e?.parent || '',
    motherOcc: saved.motherOcc || '',
    motherPhone: saved.motherPhone || (e?.phone ? e.phone.replace('+91 ', '') : ''),
    motherAadhaar: saved.motherAadhaar || '',
    date: saved.date || '2026-12-16',
    time: saved.time || '11:00 am',
  }));
  const [yes, setYes] = useState(saved.conditions || []);
  const [file, setFile] = useState(!!saved.file);
  const [agree, setAgree] = useState(saved.agree !== undefined ? saved.agree : true);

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

  const handleSave = (andAdmit = false) => {
    savePaperIntake(e.id, { ...form, conditions: yes, file, agree });
    toast(isAlreadyAdmitted ? 'Questionnaire saved & synced to student profile' : "Questionnaire saved · pre-filled for admission & Manpreet Ma'am");
    if (andAdmit && !isAlreadyAdmitted) go(`admission/${e.id}`);
    else if (andAdmit && admittedStudent) go(`student/${admittedStudent.id}`);
    else go('enquiries');
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries', e.id]}
        title="General Questionnaire for Parents"
        desc={`${e.child} · ${e.age} yrs · ${e.parent} · ${e.phone}`}
        actions={<span className={p.btnRow}>
          <Badge>{intakeStatus[e.id] || 'Not started'}</Badge>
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
        <Full><button type="button" className={[p.upload, file ? d.okNote : ''].join(' ')} onClick={() => setFile(true)}>{file ? <IconFileCheck size={22} /> : <IconFileUpload size={22} />}<span>{file ? `Diagnosis_report_${e.child.replace(/\s+/g, '_')}.pdf · attached` : 'Attach diagnosis report (photo or PDF), if available'}</span></button></Full>
        <Full><label className={p.check}><input type="checkbox" checked={agree} onChange={(x) => setAgree(x.target.checked)} />{e.parent} has signed the declaration on the paper form (&ldquo;the above information given by me is correct&rdquo;) and agrees to the centre storing it.</label></Full>
        <Input label="Date" type="date" value={form.date} onChange={setField('date')} />
        <Input label="Time" value={form.time} onChange={setField('time')} />
      </Section>
    </>
  );
}
