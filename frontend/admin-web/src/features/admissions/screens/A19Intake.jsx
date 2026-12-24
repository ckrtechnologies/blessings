// A-19 Intake Questionnaire Viewer — matches prototype/admin-panel/features/admissions/screens/A19Intake.jsx
import { useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft } from '@tabler/icons-react';
import { Badge, Button } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetEnquiryIntakeQuery } from '../api.js';

export default function A19Intake() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useGetEnquiryIntakeQuery(id);
  const intake = data?.data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Health & Intake Questionnaire</h2>
        <Button variant="secondary" onClick={() => navigate(`/enquiries/${id}`)}>
          <IconArrowLeft size={16} /> Back to Enquiry
        </Button>
      </div>

      {isLoading && <div style={{ padding: 24 }}>Loading intake record…</div>}
      {isError && (
        <div style={{ background: 'var(--bg-surface)', padding: 20, borderRadius: 12 }}>
          No intake questionnaire has been submitted for this enquiry yet.
        </div>
      )}

      {intake && (
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>Child: <b>{intake.childName}</b> ({intake.childAge ?? '—'} yrs · {intake.gender || '—'})</div>
          <div>Diagnosis: <b>{intake.diagnosis || '—'}</b></div>
          <div>Conditions: <b>{(intake.issues || []).join(', ') || 'None'}</b></div>
          <div>Food Allergy: <b>{intake.foodAllergyDetails || 'None'}</b></div>
          <div>Medicines: <b>{intake.medicines || 'None'}</b></div>
          <div>Aadhaar (Last 4): <b>{intake.childAadhaarLast4 || 'Not provided'}</b></div>
          <div>
            Consent: <Badge tone="success">{intake.consentMethod}</Badge> signed by{' '}
            <b>{intake.consentBy}</b> on {formatDate(intake.consentAt)}
          </div>
        </div>
      )}
    </div>
  );
}
