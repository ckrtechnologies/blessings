// Public Parent Questionnaire (/frontdesk/q/:token) — uses prototype theme tokens & FormGrid
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconCheck } from '@tabler/icons-react';
import { Button, Chip, Input, Logo } from '@shared/ui';
import { Full, Section } from '@shared/web/FormGrid';
import { useGetPublicIntakeQuery, useSubmitPublicIntakeMutation } from '../deskApi';

const CONDITIONS = [
  'Fits / Seizures',
  'Food Allergy',
  'Speech delay',
  'Autism spectrum',
  'ADHD',
  'Down syndrome',
  'Developmental delay',
  'Sensory processing',
];

export default function PublicIntakePage() {
  const { token } = useParams();
  const { data, isLoading, error } = useGetPublicIntakeQuery(token);
  const [submitPublicIntake, { isLoading: submitting }] = useSubmitPublicIntakeMutation();

  const [dob, setDob] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState('');
  const [allergy, setAllergy] = useState('');
  const [conditions, setConditions] = useState([]);
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [done, setDone] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const toggleCond = (c) => {
    setConditions((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrMsg('');
    if (!consentAccepted) return setErrMsg('Please confirm consent before submitting.');
    try {
      await submitPublicIntake({
        token,
        body: {
          dob: dob || undefined,
          diagnosis: diagnosis.trim() || undefined,
          ongoingMedicines: medicines.trim() || undefined,
          foodAllergy: allergy.trim() || undefined,
          conditions,
          consentAccepted: true,
        },
      }).unwrap();
      setDone(true);
    } catch (err) {
      setErrMsg(err?.data?.error?.message || 'Unable to submit questionnaire.');
    }
  };

  return (
    <div
      data-domain="front-desk"
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg-app)',
        padding: '32px 16px',
        fontFamily: 'var(--font-family)',
      }}
    >
      <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Logo size={42} />
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)' }}>
            Parent Intake Form
          </span>
        </div>

        {isLoading ? (
          <div style={{ padding: 24, background: 'var(--color-bg-surface)', borderRadius: 12 }}>
            Loading questionnaire…
          </div>
        ) : error ? (
          <div style={{ padding: 24, background: 'var(--red-50)', color: 'var(--red-700)', borderRadius: 12 }}>
            {error?.data?.error?.message || 'This questionnaire link is invalid or expired.'}
          </div>
        ) : done ? (
          <div style={{ padding: 28, background: 'var(--green-50)', color: 'var(--green-700)', borderRadius: 12 }}>
            <h2 style={{ margin: '0 0 8px' }}>Thank you! Questionnaire submitted.</h2>
            <p style={{ margin: 0 }}>Blessings Centre team will review this before your OPD appointment.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {errMsg ? (
              <div style={{ padding: 12, borderRadius: 8, background: 'var(--red-50)', color: 'var(--red-700)' }}>
                {errMsg}
              </div>
            ) : null}

            <Section
              title={`General Questionnaire · ${data?.childName || 'Child'}`}
              desc="Confidential clinical intake for Blessings — Center for Special Education."
            >
              <Input label="Date of birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
              <Input label="Primary diagnosis" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
              <Input label="Ongoing medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
              <Input label="Food allergy" value={allergy} onChange={(e) => setAllergy(e.target.value)} />
              <Full>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                  Reported conditions
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {CONDITIONS.map((c) => (
                    <Chip key={c} active={conditions.includes(c)} onClick={() => toggleCond(c)}>
                      {c}
                    </Chip>
                  ))}
                </div>
              </Full>
              <Full>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                  />
                  I consent to Blessings Centre storing this information for therapy evaluation.
                </label>
              </Full>
              <Full>
                <Button type="submit" block={false} loading={submitting} disabled={submitting}>
                  <IconCheck size={16} />
                  Submit questionnaire
                </Button>
              </Full>
            </Section>
          </form>
        )}
      </div>
    </div>
  );
}
