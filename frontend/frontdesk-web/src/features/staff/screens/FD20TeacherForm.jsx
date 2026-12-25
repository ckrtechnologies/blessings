import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { IconArrowLeft, IconDeviceFloppy } from '@tabler/icons-react';
import { Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import AvatarPicker from '@shared/web/AvatarPicker/AvatarPicker';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'FD-20', title: 'Add Teacher', path: 'teacher-new', section: 'Management', navId: 'FD-16', states: ['default'] };

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOC_LIST = ['Resume / CV', 'Aadhaar Copy', 'PAN Copy', 'Qualification Certificates', 'RCI Registration', 'Police Verification', 'Signed Offer Letter'];

export default function FD20TeacherForm() {
  const { '*': id } = useParams();
  const { pathname } = useLocation();
  const go = useGo();
  const toast = useToast();
  const { therapists, rooms, specialities, addTeacher, updateTeacher } = useProtoStore();

  const isEdit = pathname.includes('/teacher-edit');
  const existing = useMemo(() => (isEdit && id ? therapists.find((t) => t.id === id) : null), [isEdit, id, therapists]);
  const activeSpecs = useMemo(() => specialities.filter((sp) => sp.active !== false), [specialities]);

  const [form, setForm] = useState(() => ({
    avatar: existing?.avatar || 'th1',
    name: existing?.name || '',
    gender: existing?.gender || 'Female',
    dob: existing?.dob || '',
    bloodGroup: existing?.bloodGroup || 'O+',
    aadhaar: existing?.aadhaar || '',
    pan: existing?.pan || '',
    maritalStatus: existing?.maritalStatus || 'Single',
    phone: (existing?.phone || '').replace('+91 ', ''),
    altPhone: (existing?.altPhone || '').replace('+91 ', ''),
    email: existing?.email || '',
    emergencyName: existing?.emergencyName || '',
    emergencyPhone: (existing?.emergencyPhone || '').replace('+91 ', ''),
    address: existing?.address || '',
    permanentAddress: existing?.permanentAddress || '',
    city: existing?.city || 'Karnal',
    empCode: existing?.empCode || '',
    joiningDate: existing?.joiningDate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
    employmentType: existing?.employmentType || 'Full-time',
    designation: existing?.designation || 'Therapist / Special Educator',
    speciality: existing?.speciality || activeSpecs[0]?.name || 'Speech Therapy',
    specialities: existing?.specialities?.length
      ? existing.specialities
      : (existing?.speciality ? existing.speciality.split(',').map((x) => x.trim()).filter(Boolean) : [activeSpecs[0]?.name || 'Speech Therapy']),
    additionalSpecialities: existing?.additionalSpecialities || '',
    room: existing?.room || rooms[0]?.name || 'Room 1',
    workingDays: existing?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    shiftStart: existing?.shiftStart || '09:00',
    shiftEnd: existing?.shiftEnd || '17:00',
    status: existing?.status || 'Active',
    qualification: existing?.qualification || '',
    university: existing?.university || '',
    passingYear: existing?.passingYear || '',
    experienceYears: existing?.experienceYears || '',
    rciNo: existing?.rciNo || '',
    certifications: existing?.certifications || '',
    salary: existing?.salary || '',
    bankName: existing?.bankName || '',
    accountHolder: existing?.accountHolder || '',
    accountNo: existing?.accountNo || '',
    ifsc: existing?.ifsc || '',
    upiId: existing?.upiId || '',
    documents: existing?.documents || [],
    notes: existing?.notes || '',
  }));
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setForm((prev) => ({
      ...prev,
      ...existing,
      avatar: existing.avatar || prev.avatar,
      phone: (existing.phone || '').replace('+91 ', ''),
      altPhone: (existing.altPhone || '').replace('+91 ', ''),
      emergencyPhone: (existing.emergencyPhone || '').replace('+91 ', ''),
      specialities: existing.specialities?.length
        ? existing.specialities
        : existing.speciality
          ? existing.speciality.split(',').map((x) => x.trim()).filter(Boolean)
          : prev.specialities,
    }));
  }, [existing]);

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const setVal = (k) => (v) => setForm((prev) => ({ ...prev, [k]: v }));
  const toggleDay = (d) => setForm((prev) => ({
    ...prev,
    workingDays: prev.workingDays.includes(d) ? prev.workingDays.filter((x) => x !== d) : [...prev.workingDays, d],
  }));
  const toggleDoc = (doc) => setForm((prev) => ({
    ...prev,
    documents: prev.documents.includes(doc) ? prev.documents.filter((x) => x !== doc) : [...prev.documents, doc],
  }));

  const toggleSpec = (name) => setForm((prev) => {
    const next = prev.specialities.includes(name)
      ? prev.specialities.filter((x) => x !== name)
      : [...prev.specialities, name];
    return { ...prev, specialities: next, speciality: next.join(', ') };
  });

  const missing = [];
  if (!form.name.trim()) missing.push('Full name');
  if (!form.phone.trim()) missing.push('Mobile number');
  if (!form.specialities.length) missing.push('At least one therapy / speciality');
  if (!form.joiningDate) missing.push('Joining date');

  const save = async () => {
    setSubmitted(true);
    if (missing.length) {
      toast(`Please fill mandatory fields: ${missing.join(', ')}`);
      return;
    }
    const payload = {
      ...form,
      name: form.name.trim(),
      speciality: form.specialities.join(', '),
      phone: form.phone.trim().startsWith('+91') ? form.phone.trim() : `+91 ${form.phone.trim()}`,
      altPhone: form.altPhone.trim() ? (form.altPhone.trim().startsWith('+91') ? form.altPhone.trim() : `+91 ${form.altPhone.trim()}`) : '',
      emergencyPhone: form.emergencyPhone.trim() ? (form.emergencyPhone.trim().startsWith('+91') ? form.emergencyPhone.trim() : `+91 ${form.emergencyPhone.trim()}`) : '',
      aadhaar: form.aadhaar.replace(/\D/g, '').slice(-4),
    };
    try {
      if (isEdit && existing) {
        await updateTeacher(existing.id, payload);
        toast(`Updated employment profile for ${payload.name}`);
      } else {
        await addTeacher(payload);
        toast(`Added teacher ${payload.name} with full employment profile`);
      }
      go('teachers');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save teacher'));
    }
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Management', 'Teachers', isEdit ? (existing?.name || 'Edit teacher') : 'New employment form']}
        title={isEdit ? `Edit teacher · ${existing?.name || ''}` : 'Teacher Employment Form'}
        desc="Capture complete personal, contact, employment, RCI qualification, bank/payroll, and document records."
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => go('teachers')}><IconArrowLeft size={16} />Back to Teachers</Button><Button size="sm" block={false} onClick={save}><IconDeviceFloppy size={16} />{isEdit ? 'Save changes' : 'Save teacher'}</Button></span>}
      />

      <div className={s.form}>
        <Section title="1. Profile photo & personal identity" sub="Avatar appears across calendars, allocations, and parent/teacher views.">
          <AvatarPicker role="teacher" name={form.name} value={form.avatar} onChange={setVal('avatar')} />
          <Input label="Full name *" error={submitted && !form.name.trim() ? 'Required' : ''} value={form.name} onChange={set('name')} placeholder="e.g. Ms Priya Verma" />
          <SearchSelect label="Gender" value={form.gender} onChange={setVal('gender')} options={['Female', 'Male', 'Other'].map((g) => ({ value: g, label: g }))} />
          <Input label="Date of birth" type="date" value={form.dob} onChange={set('dob')} />
          <SearchSelect label="Blood group" value={form.bloodGroup} onChange={setVal('bloodGroup')} options={['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => ({ value: b, label: b }))} />
          <Input label="Aadhaar (last 4 digits only)" maxLength={4} value={form.aadhaar} onChange={set('aadhaar')} placeholder="e.g. 4821" />
          <Input label="PAN number" value={form.pan} onChange={set('pan')} placeholder="e.g. ABCDE1234F" />
          <SearchSelect label="Marital status" value={form.maritalStatus} onChange={setVal('maritalStatus')} options={['Single', 'Married', 'Other'].map((m) => ({ value: m, label: m }))} />
        </Section>

        <Section title="2. Contact & emergency details">
          <Input label="Mobile (login / WhatsApp) *" prefix="+91" error={submitted && !form.phone.trim() ? 'Required' : ''} value={form.phone} onChange={set('phone')} placeholder="98120 11223" />
          <Input label="Alternate mobile" prefix="+91" value={form.altPhone} onChange={set('altPhone')} placeholder="98120 00000" />
          <Input label="Email address" type="email" value={form.email} onChange={set('email')} placeholder="priya@blessings.in" />
          <Input label="City / Area" value={form.city} onChange={set('city')} placeholder="Karnal" />
          <Input label="Emergency contact name" value={form.emergencyName} onChange={set('emergencyName')} placeholder="e.g. Rajesh Verma (Father)" />
          <Input label="Emergency contact mobile" prefix="+91" value={form.emergencyPhone} onChange={set('emergencyPhone')} placeholder="98120 22334" />
          <Full><Input label="Current residential address" value={form.address} onChange={set('address')} placeholder="House no, sector / colony, Karnal" /></Full>
          <Full><Input label="Permanent address" value={form.permanentAddress} onChange={set('permanentAddress')} placeholder="Same as current address if applicable" /></Full>
        </Section>

        <Section title="3. Employment & schedule">
          <Input label="Employee code" value={form.empCode} onChange={set('empCode')} placeholder="Auto-generated (e.g. EMP-001)" />
          <Input label="Joining date *" type="date" error={submitted && !form.joiningDate ? 'Required' : ''} value={form.joiningDate} onChange={set('joiningDate')} />
          <SearchSelect label="Employment type" value={form.employmentType} onChange={setVal('employmentType')} options={['Full-time', 'Part-time', 'Visiting / Consultant', 'Intern'].map((t) => ({ value: t, label: t }))} />
          <Input label="Designation" value={form.designation} onChange={set('designation')} placeholder="e.g. Senior Speech Therapist" />
          <Full>
            <div className={s.kv} style={{ borderBottom: 'none', paddingBottom: 4 }}>
              <b>Therapies / Specialities *</b>
              {submitted && !form.specialities.length && <span style={{ color: '#b91c1c', fontSize: 12 }}>Select at least one</span>}
            </div>
            <div className={s.chips}>
              {activeSpecs.map((sp) => (
                <Chip key={sp.id} active={form.specialities.includes(sp.name)} onClick={() => toggleSpec(sp.name)}>
                  {sp.name}
                </Chip>
              ))}
            </div>
          </Full>
          <Input label="Additional skills / notes" value={form.additionalSpecialities} onChange={set('additionalSpecialities')} placeholder="e.g. Oral motor, Sensory integration" />
          <SearchSelect label="Default room" value={form.room} onChange={setVal('room')} options={rooms.map((r) => ({ value: r.name, label: r.name, sub: r.type }))} />
          <SearchSelect label="Status" value={form.status} onChange={setVal('status')} options={['Active', 'Probation', 'On leave', 'Inactive'].map((st) => ({ value: st, label: st }))} />
          <Input label="Shift start time" type="time" value={form.shiftStart} onChange={set('shiftStart')} />
          <Input label="Shift end time" type="time" value={form.shiftEnd} onChange={set('shiftEnd')} />
          <Full>
            <div className={s.kv} style={{ borderBottom: 'none', paddingBottom: 4 }}><b>Working days</b></div>
            <div className={s.chips}>
              {DAYS.map((d) => <Chip key={d} active={form.workingDays.includes(d)} onClick={() => toggleDay(d)}>{d}</Chip>)}
            </div>
          </Full>
        </Section>

        <Section title="4. Qualifications & RCI registration">
          <Input label="Highest qualification" value={form.qualification} onChange={set('qualification')} placeholder="e.g. MASLP / BOT / M.Ed Special Ed" />
          <Input label="University / Institute" value={form.university} onChange={set('university')} placeholder="e.g. Kurukshetra University" />
          <Input label="Year of passing" value={form.passingYear} onChange={set('passingYear')} placeholder="e.g. 2021" />
          <Input label="Total experience (years)" value={form.experienceYears} onChange={set('experienceYears')} placeholder="e.g. 4" />
          <Input label="RCI / Professional registration no." value={form.rciNo} onChange={set('rciNo')} placeholder="e.g. CRR-A12345" />
          <Input label="Other certifications" value={form.certifications} onChange={set('certifications')} placeholder="e.g. ABA Level 1, PECS" />
        </Section>

        <Section title="5. Bank & payroll details" sub="Used by Super Admin for monthly salary / payout records.">
          <Input label="Monthly salary / stipend (₹)" type="number" value={form.salary} onChange={set('salary')} placeholder="e.g. 28000" />
          <Input label="Bank name" value={form.bankName} onChange={set('bankName')} placeholder="e.g. HDFC Bank" />
          <Input label="Account holder name" value={form.accountHolder} onChange={set('accountHolder')} placeholder="As per bank passbook" />
          <Input label="Account number" value={form.accountNo} onChange={set('accountNo')} placeholder="e.g. 50100234567890" />
          <Input label="IFSC code" value={form.ifsc} onChange={set('ifsc')} placeholder="e.g. HDFC0001234" />
          <Input label="UPI ID" value={form.upiId} onChange={set('upiId')} placeholder="e.g. priya@okhdfcbank" />
        </Section>

        <Section title="6. Verification documents & notes">
          <Full>
            <div className={s.kv} style={{ borderBottom: 'none', paddingBottom: 4 }}><b>Documents collected</b></div>
            <div className={s.chips}>
              {DOC_LIST.map((doc) => <Chip key={doc} active={form.documents.includes(doc)} onClick={() => toggleDoc(doc)}>{doc}</Chip>)}
            </div>
          </Full>
          <Full><Input label="HR / Joining notes" value={form.notes} onChange={set('notes')} placeholder="Probation terms, notice period, special remarks…" /></Full>
        </Section>

        <div className={s.btnRow} style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => go('teachers')}>Cancel</Button>
          <Button size="sm" block={false} onClick={save}><IconDeviceFloppy size={16} />{isEdit ? 'Save changes' : 'Save teacher'}</Button>
        </div>
      </div>
    </>
  );
}
