import { useParams } from 'react-router-dom';
import { IconArrowLeft } from '@tabler/icons-react';
import { Badge, Button, StateView } from '@shared/ui';
import PageHeader from '@shared/web/PageHeader';
import { useGetEnquiryIntakeQuery } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-19', title: 'Intake Questionnaire', path: 'intake', section: 'Students', navId: 'A-03', states: ['default'] };

export default function A19Intake() {
  const { '*': enquiryId } = useParams();
  const go = useGo();
  const intakeQ = useGetEnquiryIntakeQuery(enquiryId, { skip: !enquiryId });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: '1 1 0%', minHeight: 0 }}>
      <PageHeader
        root="Admin"
        crumbs={['Enquiries', 'Intake Form']}
        desc="Audit-logged read-only health & parent intake record (edited from Front Desk)"
        actions={
          <Button size="sm" block={false} variant="outline" onClick={() => go(`enquiry/${enquiryId}`)}>
            <IconArrowLeft size={15} />Back to Enquiry
          </Button>
        }
      />
      <StateView q={intakeQ} rows={6}>
        {(raw) => {
          const d = raw?.dataJson || raw?.data || raw || {};
          const c = d.child || {};
          const f = d.father || {};
          const m = d.mother || {};
          const issues = Array.isArray(d.issues) ? d.issues : [];
          return (
            <div className={s.half}>
              <div className={s.panel}>
                <h3 className={s.pTitle}>
                  <span>Child &amp; Health Intake</span>
                  <Badge tone="info">View only</Badge>
                </h3>
                <div className={s.kv}>Child Name<b>{c.name || d.childName || '—'}</b></div>
                <div className={s.kv}>Age / Gender<b>{c.age ?? d.age ?? '—'} yrs · {c.gender || d.gender || '—'}</b></div>
                <div className={s.kv}>Place<b>{c.place || d.place || '—'}</b></div>
                <div className={s.kv}>Weight / Height<b>{c.weightKg ?? d.weightKg ?? '—'} kg / {c.heightCm ?? d.heightCm ?? '—'} cm</b></div>
                <div className={s.kv}>Aadhaar Last 4<b>{c.aadhaarLast4 || d.childAadhaarLast4 || '—'}</b></div>
                <div className={s.kv}>Diagnosis<b>{c.diagnosis || d.diagnosis || '—'}</b></div>
                <div className={s.kv}>Medicines<b>{d.medicines || '—'}</b></div>
                <div className={s.kv}>Conditions<b>{issues.length ? issues.join(', ') : 'None'}</b></div>
              </div>
              <div className={s.panel}>
                <h3 className={s.pTitle}><span>Parents</span></h3>
                <div className={s.kv}>Father<b>{f.name || d.fatherName || '—'} · {f.mobile || d.fatherContact || '—'}</b></div>
                <div className={s.kv}>Mother<b>{m.name || d.motherName || '—'} · {m.mobile || d.motherContact || '—'}</b></div>
              </div>
            </div>
          );
        }}
      </StateView>
    </div>
  );
}
