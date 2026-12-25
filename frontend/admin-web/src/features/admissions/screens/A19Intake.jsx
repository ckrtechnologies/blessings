import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCheck } from '@tabler/icons-react';
import { Badge, Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import { useGetEnquiryIntakeQuery, useSubmitPaperIntakeMutation } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-19', title: 'Intake Questionnaire', path: 'intake', section: 'Students', navId: 'A-03', states: ['default'] };

export default function A19Intake() {
  const { '*': enquiryId } = useParams();
  const go = useGo();
  const toast = useToast();
  const intakeQ = useGetEnquiryIntakeQuery(enquiryId, { skip: !enquiryId });
  const [saveIntake, { isLoading: saving }] = useSubmitPaperIntakeMutation();

  const [form, setForm] = useState({
    childName: '',
    age: '',
    gender: 'boy',
    place: '',
    weightKg: '',
    heightCm: '',
    diagnosis: '',
    childAadhaarLast4: '',
    medicines: '',
    fatherName: '',
    fatherContact: '',
    motherName: '',
    motherContact: '',
    consentAccepted: true,
  });

  useEffect(() => {
    const raw = intakeQ.data?.dataJson || intakeQ.data?.data || intakeQ.data;
    if (!raw || typeof raw !== 'object') return;
    setForm((prev) => ({
      ...prev,
      childName: raw.childName || '',
      age: raw.age ?? '',
      gender: raw.gender || 'boy',
      place: raw.place || '',
      weightKg: raw.weightKg ?? '',
      heightCm: raw.heightCm ?? '',
      diagnosis: raw.diagnosis || '',
      childAadhaarLast4: raw.childAadhaarLast4 || '',
      medicines: raw.medicines || '',
      fatherName: raw.fatherName || '',
      fatherContact: raw.fatherContact || '',
      motherName: raw.motherName || '',
      motherContact: raw.motherContact || '',
      consentAccepted: true,
    }));
  }, [intakeQ.data]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await saveIntake({
        id: enquiryId,
        data: {
          ...form,
          age: form.age === '' ? null : Number(form.age),
          weightKg: form.weightKg === '' ? null : Number(form.weightKg),
          heightCm: form.heightCm === '' ? null : Number(form.heightCm),
        },
        consentAccepted: true,
      }).unwrap();
      toast('Saved intake questionnaire');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save intake'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: '1 1 0%', minHeight: 0 }}>
      <PageHeader
        root="Admin"
        crumbs={['Enquiries', 'Intake Form']}
        desc="Audit-logged health & parent intake record"
        actions={
          <Button size="sm" block={false} variant="outline" onClick={() => go(`enquiry/${enquiryId}`)}>
            <IconArrowLeft size={15} />Back to Enquiry
          </Button>
        }
      />
      <StateView q={intakeQ} rows={6}>
        {() => (
          <form className={s.panel} onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className={s.pTitle}>
              <span>Child &amp; Parent Intake</span>
              <Badge tone="info">Audit-logged read</Badge>
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
              <Input label="Child Name" value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} required />
              <Input label="Age (yrs)" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
              <Input label="Place / Area" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
              <Input label="Weight (kg)" type="number" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
              <Input label="Height (cm)" type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} />
              <Input label="Aadhaar Last 4" maxLength={4} value={form.childAadhaarLast4} onChange={(e) => setForm({ ...form, childAadhaarLast4: e.target.value })} />
              <Input label="Diagnosis" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
              <Input label="Medicines" value={form.medicines} onChange={(e) => setForm({ ...form, medicines: e.target.value })} />
              <Input label="Father Name" value={form.fatherName} onChange={(e) => setForm({ ...form, fatherName: e.target.value })} />
              <Input label="Father Contact" value={form.fatherContact} onChange={(e) => setForm({ ...form, fatherContact: e.target.value })} />
              <Input label="Mother Name" value={form.motherName} onChange={(e) => setForm({ ...form, motherName: e.target.value })} />
              <Input label="Mother Contact" value={form.motherContact} onChange={(e) => setForm({ ...form, motherContact: e.target.value })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" size="sm" block={false} loading={saving} disabled={saving}>
                <IconCheck size={15} />Save Intake
              </Button>
            </div>
          </form>
        )}
      </StateView>
    </div>
  );
}
