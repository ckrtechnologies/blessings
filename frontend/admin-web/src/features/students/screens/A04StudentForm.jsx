import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { IconArrowLeft, IconCheck, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { AdmitStudentSchema, UpdateStudentSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import {
  useAdmitStudentMutation,
  useGetEnquiriesQuery,
  useGetFeeSlabsQuery,
  useGetStudentQuery,
  useGetTeachersQuery,
  useGetTherapyTypesQuery,
  useReplaceEnrolmentsMutation,
  useUpdateStudentMutation,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-04', title: 'Admit / Edit Student', path: 'admit', section: 'Students', navId: 'A-05', states: ['default'] };

const GENDER_OPTS = [
  { value: 'boy', label: 'Boy' },
  { value: 'girl', label: 'Girl' },
  { value: 'other', label: 'Other' },
];
const RELATION_OPTS = [
  { value: 'mother', label: 'Mother' },
  { value: 'father', label: 'Father' },
  { value: 'guardian', label: 'Guardian' },
];
const STATUS_OPTS = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'discharged', label: 'Discharged' },
];

export default function A04StudentForm({ mode = 'admit' }) {
  const { '*': editId } = useParams();
  const [searchParams] = useSearchParams();
  const enquiryId = searchParams.get('enquiryId') || '';
  const go = useGo();
  const toast = useToast();
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const isEdit = mode === 'edit' && !!editId;
  const stQ = useGetStudentQuery({ id: editId, view: 'full' }, { skip: !isEdit });
  const enqQ = useGetEnquiriesQuery(undefined, { skip: isEdit || !enquiryId });
  const spQ = useGetTherapyTypesQuery();
  const thQ = useGetTeachersQuery();
  const slabsQ = useGetFeeSlabsQuery();

  const [admitStudent, { isLoading: admitting }] = useAdmitStudentMutation();
  const [updateStudent, { isLoading: updating }] = useUpdateStudentMutation();
  const [replaceEnrolments] = useReplaceEnrolmentsMutation();

  const therapies = Array.isArray(spQ.data) ? spQ.data : spQ.data?.items || [];
  const teachers = Array.isArray(thQ.data) ? thQ.data : thQ.data?.items || [];
  const hourOpts = useMemo(() => {
    const list = Array.isArray(slabsQ.data) ? slabsQ.data : slabsQ.data?.items || [];
    return list.map((sl) => ({
      value: String(Number(sl.hours)),
      label: `${Number(sl.hours)} hr${Number(sl.hours) === 1 ? '' : 's'}/day`,
    }));
  }, [slabsQ.data]);

  const [form, setForm] = useState({
    name: '',
    dob: '',
    gender: 'boy',
    address: '',
    relation: 'mother',
    parentName: '',
    mobile: '',
    email: '',
    hoursPerDay: '1',
    discountRs: '0',
    joinedOn: todayIst,
    status: 'active',
    enrolments: [{ therapyTypeId: '', therapistId: '' }],
  });
  const [errs, setErrs] = useState({});

  const enquiry = useMemo(() => {
    if (!enquiryId) return null;
    const list = Array.isArray(enqQ.data) ? enqQ.data : enqQ.data?.items || [];
    return list.find((e) => e.id === enquiryId) || null;
  }, [enqQ.data, enquiryId]);

  useEffect(() => {
    if (enquiry && !isEdit) {
      const approxYear = new Date().getFullYear() - Number(enquiry.childAge || 5);
      setForm((prev) => ({
        ...prev,
        name: enquiry.childName || '',
        dob: `${approxYear}-01-01`,
        parentName: enquiry.parentName || '',
        mobile: enquiry.mobile || '',
      }));
    }
  }, [enquiry, isEdit]);

  useEffect(() => {
    if (isEdit && stQ.data?.id) {
      const st = stQ.data;
      setForm({
        name: st.name || '',
        dob: st.dob ? String(st.dob).slice(0, 10) : '',
        gender: st.gender || 'boy',
        address: st.address || '',
        relation: st.parent?.relation || st.parentRelation || 'mother',
        parentName: st.parent?.name || st.parentName || '',
        mobile: st.parent?.mobile || st.parentMobile || '',
        email: st.parent?.email || st.parentEmail || '',
        hoursPerDay: String(st.plan?.hoursPerDay ?? st.hoursPerDay ?? 1),
        discountRs: String(Math.round(Number(st.plan?.discountPaise ?? st.discountPaise ?? 0) / 100)),
        joinedOn: st.joinedOn ? String(st.joinedOn).slice(0, 10) : todayIst,
        status: st.status || 'active',
        enrolments:
          (st.enrolments || []).length > 0
            ? st.enrolments.map((e) => ({ therapyTypeId: e.therapyTypeId, therapistId: e.therapistId }))
            : [{ therapyTypeId: '', therapistId: '' }],
      });
    }
  }, [isEdit, stQ.data, todayIst]);

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const cleanEnrolments = form.enrolments.filter((e) => e.therapyTypeId && e.therapistId);

    if (isEdit) {
      const payload = {
        name: form.name.trim(),
        dob: form.dob,
        gender: form.gender,
        address: form.address.trim() || null,
        hoursPerDay: Number(form.hoursPerDay),
        discountPaise: Math.round(Number(form.discountRs || 0) * 100),
        status: form.status,
        joinedOn: form.joinedOn,
      };
      const v = validateWithZod(UpdateStudentSchema, payload);
      if (!v.ok) {
        setErrs(v.errors);
        toast.error(v.firstError || 'Check student fields');
        return;
      }
      setErrs({});
      try {
        await updateStudent({ id: editId, ...v.data }).unwrap();
        if (cleanEnrolments.length > 0) {
          await replaceEnrolments({ id: editId, enrolments: cleanEnrolments }).unwrap();
        }
        toast(`Updated ${v.data.name}`);
        go(`student/${editId}`);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Unable to update student'));
      }
      return;
    }

    const cleanedMobile = form.mobile.replace(/\D/g, '').slice(-10);
    const payload = {
      fromEnquiryId: enquiryId || null,
      child: {
        name: form.name.trim(),
        dob: form.dob,
        gender: form.gender,
        address: form.address.trim() || null,
      },
      login: {
        name: form.parentName.trim() || undefined,
        relation: form.relation,
        mobile: cleanedMobile,
        email: form.email.trim() || null,
      },
      enrolments: cleanEnrolments,
      plan: {
        hoursPerDay: Number(form.hoursPerDay),
        discountPaise: Math.round(Number(form.discountRs || 0) * 100),
        joinedOn: form.joinedOn,
      },
    };
    const v = validateWithZod(AdmitStudentSchema, payload);
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check admission fields');
      return;
    }
    setErrs({});
    try {
      const created = await admitStudent(v.data).unwrap();
      toast(`Admitted ${created?.name || v.data.child.name}`);
      go(created?.id ? `student/${created.id}` : 'students');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to admit student'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: '1 1 0%', minHeight: 0 }}>
      <PageHeader
        root="Admin"
        crumbs={['Students', isEdit ? 'Edit Student' : 'Admit Student']}
        desc={isEdit ? 'Edit profile, therapy allocation, and Admin-only monthly discount' : 'Admit a new student with therapy allocation and fee plan'}
        actions={
          <Button size="sm" block={false} variant="outline" onClick={() => go(isEdit ? `student/${editId}` : 'students')}>
            <IconArrowLeft size={15} />Back
          </Button>
        }
      />

      <form className={s.panel} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          <Input label="Student Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs['child.name'] || errs.name} required />
          <Input label="Date of Birth" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} error={errs['child.dob'] || errs.dob} required />
          <SearchSelect label="Gender" value={form.gender} onChange={(val) => setForm({ ...form, gender: val })} options={GENDER_OPTS} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />

          {!isEdit && (
            <>
              <SearchSelect label="Parent Relation" value={form.relation} onChange={(val) => setForm({ ...form, relation: val })} options={RELATION_OPTS} />
              <Input label="Parent Name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} error={errs['login.name']} />
              <Input label="Parent Mobile (Login)" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} error={errs['login.mobile']} required />
              <Input label="Parent Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errs['login.email']} />
            </>
          )}

          <SearchSelect label="Hours / Day" value={form.hoursPerDay} onChange={(val) => setForm({ ...form, hoursPerDay: val })} options={hourOpts} />
          <Input label="Admin Monthly Discount (₹)" type="number" min="0" step="1" value={form.discountRs} onChange={(e) => setForm({ ...form, discountRs: e.target.value })} error={errs['plan.discountPaise'] || errs.discountPaise} />
          <Input label="Joining / Start Date" type="date" value={form.joinedOn} onChange={(e) => setForm({ ...form, joinedOn: e.target.value })} />
          {isEdit && <SearchSelect label="Status" value={form.status} onChange={(val) => setForm({ ...form, status: val })} options={STATUS_OPTS} />}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b style={{ fontSize: 13 }}>Therapy &amp; Teacher Allocation</b>
            <Button type="button" size="xs" block={false} variant="outline" onClick={() => setForm((p) => ({ ...p, enrolments: [...p.enrolments, { therapyTypeId: '', therapistId: '' }] }))}>
              <IconPlus size={13} />Add therapy
            </Button>
          </div>
          {form.enrolments.map((enr, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end' }}>
              <SearchSelect
                label="Therapy"
                value={enr.therapyTypeId}
                onChange={(val) => setForm((p) => ({ ...p, enrolments: p.enrolments.map((item, i) => (i === idx ? { ...item, therapyTypeId: val } : item)) }))}
                options={therapies.map((t) => ({ value: t.id, label: t.name }))}
              />
              <SearchSelect
                label="Teacher"
                value={enr.therapistId}
                onChange={(val) => setForm((p) => ({ ...p, enrolments: p.enrolments.map((item, i) => (i === idx ? { ...item, therapistId: val } : item)) }))}
                options={teachers.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))}
              />
              {form.enrolments.length > 1 && (
                <Button type="button" size="xs" block={false} variant="danger" onClick={() => setForm((p) => ({ ...p, enrolments: p.enrolments.filter((_, i) => i !== idx) }))}>
                  <IconTrash size={13} />
                </Button>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button type="button" size="sm" block={false} variant="outline" onClick={() => go(isEdit ? `student/${editId}` : 'students')}>Cancel</Button>
          <Button type="submit" size="sm" block={false} loading={admitting || updating} disabled={admitting || updating}>
            <IconCheck size={15} />{isEdit ? 'Save Changes' : 'Admit Student'}
          </Button>
        </div>
      </form>
    </div>
  );
}
