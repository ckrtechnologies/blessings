// A-29 Enquiry Detail — matches prototype/admin-panel/features/admissions/screens/A29EnquiryDetail.jsx
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconClipboardText, IconSend, IconUserCheck } from '@tabler/icons-react';
import { Badge, Button, Input } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetEnquiriesQuery, useSendIntakeLinkMutation, useUpdateEnquiryMutation } from '../api.js';

export default function A29EnquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data } = useGetEnquiriesQuery({});
  const enquiry =
    location.state?.enquiry || (data?.data || []).find((e) => e.id === id) || null;

  const [updateEnquiry, { isLoading: updating }] = useUpdateEnquiryMutation();
  const [sendLink, { isLoading: sending }] = useSendIntakeLinkMutation();
  const [notes, setNotes] = useState(enquiry?.notes || '');
  const [followUpOn, setFollowUpOn] = useState(enquiry?.followUpOn || '');
  const [msg, setMsg] = useState('');

  if (!enquiry) {
    return (
      <div style={{ padding: 24 }}>
        Enquiry not found. <Button onClick={() => navigate('/enquiries')}>Back to Enquiries</Button>
      </div>
    );
  }

  const handleFollowUp = async () => {
    setMsg('');
    await updateEnquiry({
      id: enquiry.id,
      status: 'follow_up',
      followUpOn: followUpOn || null,
      notes: notes || null,
    }).unwrap();
    setMsg('Enquiry updated to Follow Up.');
  };

  const handleSendLink = async () => {
    setMsg('');
    const res = await sendLink(enquiry.id).unwrap();
    setMsg(`Intake link generated for ${res.data.sentTo}. Token: ${res.data.token}`);
  };

  const goAdmit = () => {
    const qs = new URLSearchParams({
      enquiryId: enquiry.id,
      childName: enquiry.childName,
      parentName: enquiry.parentName,
      mobile: enquiry.mobile,
    });
    navigate(`/admit?${qs.toString()}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>
            {enquiry.childName} ({enquiry.code}) <Badge>{enquiry.status}</Badge>
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            {enquiry.parentName} · {enquiry.mobile} · Logged {formatDate(enquiry.createdAt)}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => navigate('/enquiries')}>
            <IconArrowLeft size={16} /> Back to Enquiries
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/intake/${enquiry.id}`)}>
            <IconClipboardText size={16} /> View Intake
          </Button>
          {enquiry.status !== 'converted' && (
            <Button onClick={goAdmit}>
              <IconUserCheck size={16} /> Admit Student
            </Button>
          )}
        </div>
      </div>

      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Enquiry Summary</h3>
          <div>Concern: <b>{enquiry.concern}</b></div>
          <div>Source: <b>{enquiry.source}</b></div>
          <div>Intake Status: <Badge>{enquiry.intakeStatus}</Badge></div>
          <Button variant="secondary" onClick={handleSendLink} loading={sending}>
            <IconSend size={16} /> Send Parent Intake Link
          </Button>
        </div>

        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Follow-up & Notes</h3>
          <Input label="Follow-up Date" type="date" value={followUpOn} onChange={(e) => setFollowUpOn(e.target.value)} />
          <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call summary…" />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={handleFollowUp} loading={updating}>Save Follow-up</Button>
            <Button
              variant="secondary"
              onClick={() => updateEnquiry({ id: enquiry.id, status: 'not_interested', notes })}
            >
              Mark Lost
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
