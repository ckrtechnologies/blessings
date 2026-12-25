import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Badge, Button, Chip, Input, Logo } from '@shared/ui';
import { useGetPublicIntakeQuery, useSubmitPublicIntakeMutation } from '../../../store/deskApi';
import { Section, Full } from '@shared/web/FormGrid';
import p from '@shared/web/page.module.css';

const ISSUES = [
  'Speech delay',
  'Hyperactivity / ADHD',
  'Autism spectrum traits',
  'Sensory processing',
  'Motor / coordination',
  'Fits / Seizures',
  'Food allergy',
];

export default function PublicIntakePage() {
  const { token } = useParams();
  const { data, isLoading, isError } = useGetPublicIntakeQuery(token, { skip: !token });
  const [submitPublicIntake, { isLoading: saving, isSuccess }] = useSubmitPublicIntakeMutation();

  const [child, setChild] = useState('');
  const [dob, setDob] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherPhone, setMotherPhone] = useState('');
  const [issues, setIssues] = useState([]);
  const [foodAllergyDetails, setFoodAllergyDetails] = useState('');
  const [medicines, setMedicines] = useState('');
  const [declaration, setDeclaration] = useState(false);
  const [err, setErr] = useState('');

  const toggleIssue = (item) =>
    setIssues((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!declaration) return setErr('Please confirm the parent declaration before submitting.');
    setErr('');
    try {
      await submitPublicIntake({
        token,
        child: {
          name: (child || data?.childName || '').trim(),
          age: Math.min(25, Math.max(1, Number(data?.childAge || 4) || 4)),
          gender: 'boy',
        },
        father: { name: fatherName, mobile: fatherPhone },
        mother: { name: motherName, mobile: motherPhone },
        issues,
        foodAllergyDetails,
        medicines,
        declaration: {
          accepted: true,
          name: (motherName || fatherName || data?.parentName || 'Parent').trim(),
          textVersion: 'v1.0',
        },
      }).unwrap();
    } catch (apiErr) {
      setErr(apiErr?.data?.error?.message || 'Unable to submit questionnaire.');
    }
  };

  if (isLoading) return <div className={p.card}>Loading intake questionnaire…</div>;
  if (isError) return <div className={p.card}>This intake link is invalid or has expired.</div>;
  if (isSuccess || data?.intakeStatus === 'submitted') {
    return (
      <div className={p.card} style={{ maxWidth: 640, margin: '48px auto', padding: 32 }}>
        <Logo size={42} />
        <h2 style={{ marginTop: 16 }}>Thank you! Questionnaire submitted.</h2>
        <p>Our team at Blessings has received your child&apos;s intake details.</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 780, margin: '32px auto', padding: '0 16px' }}>
      <div className={p.card} style={{ padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Logo size={36} />
          <Badge tone="brand">Intake Questionnaire</Badge>
        </div>
        <h2>{data?.childName ? `Intake for ${data.childName}` : 'Child Intake Questionnaire'}</h2>
        <p style={{ marginBottom: 20 }}>Please complete all sections accurately so our team can prepare for your OPD.</p>
        <form onSubmit={onSubmit}>
          <Section title="Child Details">
            <Input label="Child Name" value={child || data?.childName || ''} onChange={(e) => setChild(e.target.value)} />
            <Input label="Date of Birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
          </Section>
          <Section title="Parent / Guardian Details">
            <Input label="Father's Name" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
            <Input label="Father's Mobile" value={fatherPhone} onChange={(e) => setFatherPhone(e.target.value)} />
            <Input label="Mother's Name" value={motherName} onChange={(e) => setMotherName(e.target.value)} />
            <Input label="Mother's Mobile" value={motherPhone} onChange={(e) => setMotherPhone(e.target.value)} />
          </Section>
          <Section title="Health & Concerns">
            <Full>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {ISSUES.map((item) => (
                  <Chip key={item} active={issues.includes(item)} onClick={() => toggleIssue(item)}>
                    {item}
                  </Chip>
                ))}
              </div>
            </Full>
            <Input label="Food Allergy Details" value={foodAllergyDetails} onChange={(e) => setFoodAllergyDetails(e.target.value)} />
            <Input label="Current Medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
          </Section>
          <Section title="Consent & Declaration">
            <Full>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={declaration}
                  onChange={(e) => setDeclaration(e.target.checked)}
                />
                <span>I confirm that the above information is accurate and consent to Blessings storing this intake record.</span>
              </label>
            </Full>
          </Section>
          {err && <div style={{ color: '#C62828', marginBottom: 12 }}>{err}</div>}
          <Button type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit Questionnaire'}</Button>
        </form>
      </div>
    </div>
  );
}
