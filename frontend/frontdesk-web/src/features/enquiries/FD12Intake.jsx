// FD-12 Paper Intake — write-once parent questionnaire form using prototype FormGrid & PageHeader
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconCheck } from '@tabler/icons-react';
import { Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import { Full, Section } from '@shared/web/FormGrid';
import { useSubmitPaperIntakeMutation } from '../deskApi';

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

export default function FD12Intake() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitPaperIntake, { isLoading }] = useSubmitPaperIntakeMutation();

  const [dob, setDob] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState('');
  const [allergy, setAllergy] = useState('');
  const [conditions, setConditions] = useState([]);
  const [motherName, setMotherName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(true);

  const toggleCond = (c) => {
    setConditions((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!consentAccepted) return toast('Parent consent must be confirmed');
    try {
      await submitPaperIntake({
        enquiryId: id,
        body: {
          dob: dob || undefined,
          diagnosis: diagnosis.trim() || undefined,
          ongoingMedicines: medicines.trim() || undefined,
          foodAllergy: allergy.trim() || undefined,
          conditions,
          motherName: motherName.trim() || undefined,
          fatherName: fatherName.trim() || undefined,
          childAadhaarLast4: aadhaarLast4.trim() || undefined,
          consentAccepted: true,
        },
      }).unwrap();
      toast('Paper intake saved (write-once)');
      navigate(`/enquiries/${id}`);
    } catch (err) {
      toast(err?.data?.error?.message || 'Failed to save intake');
    }
  };

  return (
    <form onSubmit={handleSave}>
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries', id, 'Paper Intake']}
        title="Paper Intake Questionnaire"
        desc="Write-once intake capture. Once submitted, health records are visible only to Super Admin and assigned therapists."
        actions={
          <Button type="button" size="sm" block={false} variant="outline" onClick={() => navigate(`/enquiries/${id}`)}>
            <IconArrowLeft size={16} />
            Back
          </Button>
        }
      />

      <Section title="Clinical &amp; Health">
        <Input label="Date of birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
        <Input label="Primary diagnosis" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        <Input label="Ongoing medicines" value={medicines} onChange={(e) => setMedicines(e.target.value)} />
        <Input label="Food allergy (if any)" value={allergy} onChange={(e) => setAllergy(e.target.value)} />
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
      </Section>

      <Section title="Parents &amp; Consent">
        <Input label="Mother's name" value={motherName} onChange={(e) => setMotherName(e.target.value)} />
        <Input label="Father's name" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
        <Input
          label="Child Aadhaar (last 4 digits only)"
          maxLength={4}
          value={aadhaarLast4}
          onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, ''))}
        />
        <Full>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
            />
            Parent signed physical intake &amp; therapy consent form
          </label>
        </Full>
        <Full>
          <Button type="submit" size="sm" block={false} loading={isLoading} disabled={isLoading}>
            <IconCheck size={16} />
            Submit intake
          </Button>
        </Full>
      </Section>
    </form>
  );
}
