// A-04 Admit Student — matches prototype/admin-panel/features/admissions/screens/A04NewAdmission.jsx
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IconArrowLeft, IconCheck } from '@tabler/icons-react';
import { Button, Input, SearchableSelect } from '../../../shared/ui/index.js';
import { useAdmitStudentMutation, useGetTherapistsQuery, useGetTherapyTypesQuery } from '../api.js';

export default function A04NewAdmission() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromEnquiryId = searchParams.get('enquiryId') || null;

  const [admit, { isLoading }] = useAdmitStudentMutation();
  const { data: ttRes } = useGetTherapyTypesQuery();
  const { data: thRes } = useGetTherapistsQuery();

  const therapyTypes = (ttRes?.data || []).map((t) => ({ value: t.id, label: t.name }));
  const therapists = (thRes?.data || []).map((t) => ({ value: t.id, label: t.name }));

  const [name, setName] = useState(searchParams.get('childName') || '');
  const [dob, setDob] = useState('2021-03-14');
  const [gender, setGender] = useState('boy');
  const [address, setAddress] = useState('');
  const [parentName, setParentName] = useState(searchParams.get('parentName') || '');
  const [relation, setRelation] = useState('mother');
  const [mobile, setMobile] = useState(searchParams.get('mobile') || '');
  const [hoursPerDay, setHoursPerDay] = useState('1');
  const [discountRupees, setDiscountRupees] = useState('0');
  const [joinedOn, setJoinedOn] = useState(new Date().toISOString().slice(0, 10));
  const [therapyTypeId, setTherapyTypeId] = useState('');
  const [therapistId, setTherapistId] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await admit({
        fromEnquiryId,
        child: { name, dob, gender, address: address || null },
        login: { name: parentName || undefined, relation, mobile },
        enrolments: therapyTypeId && therapistId ? [{ therapyTypeId, therapistId }] : [],
        plan: {
          hoursPerDay: Number(hoursPerDay),
          discountPaise: Math.max(0, Math.round(Number(discountRupees || 0) * 100)),
          joinedOn,
        },
      }).unwrap();
      navigate(`/students/${res.data.id}`);
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Failed to admit student');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Admit Student</h2>
        <Button variant="secondary" onClick={() => navigate('/students')}>
          <IconArrowLeft size={16} /> Back
        </Button>
      </div>

      {err && (
        <div style={{ background: 'var(--error-bg)', color: 'var(--error)', padding: 12, borderRadius: 8 }}>
          {err}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <Input label="Child Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Date of Birth" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} />
        <SearchableSelect
          label="Gender"
          allLabel="Select gender"
          options={[
            { value: 'boy', label: 'Boy' },
            { value: 'girl', label: 'Girl' },
            { value: 'other', label: 'Other' },
          ]}
          value={gender}
          onChange={(v) => v && setGender(v)}
        />
        <Input label="Admission Date" type="date" required value={joinedOn} onChange={(e) => setJoinedOn(e.target.value)} />
        <Input label="Parent Name" value={parentName} onChange={(e) => setParentName(e.target.value)} />
        <SearchableSelect
          label="Relation"
          allLabel="Select relation"
          options={[
            { value: 'mother', label: 'Mother' },
            { value: 'father', label: 'Father' },
            { value: 'guardian', label: 'Guardian' },
          ]}
          value={relation}
          onChange={(v) => v && setRelation(v)}
        />
        <Input label="Parent Mobile (10 digits)" required value={mobile} onChange={(e) => setMobile(e.target.value)} />
        <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <Input label="Hours / Day (1-6)" type="number" step="0.5" min="1" max="6" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} />
        <Input label="Monthly Discount (₹)" type="number" min="0" value={discountRupees} onChange={(e) => setDiscountRupees(e.target.value)} />
        <SearchableSelect
          label="Initial Therapy"
          allLabel="Optional"
          options={therapyTypes}
          value={therapyTypeId}
          onChange={setTherapyTypeId}
        />
        <SearchableSelect
          label="Assigned Teacher"
          allLabel="Optional"
          options={therapists}
          value={therapistId}
          onChange={setTherapistId}
        />
      </div>

      <div>
        <Button type="submit" loading={isLoading}>
          <IconCheck size={16} /> Complete Admission
        </Button>
      </div>
    </form>
  );
}
