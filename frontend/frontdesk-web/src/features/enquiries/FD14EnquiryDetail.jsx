// FD-14 Enquiry Detail — 1:1 prototype layout wired to deskApi (Book OPD, Send Intake Link, Paper Intake)
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarPlus, IconClipboardText, IconLink } from '@tabler/icons-react';
import { Badge, Button, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import { Full, Section } from '@shared/web/FormGrid';
import OwnerSlotPicker from '../appointments/OwnerSlotPicker';
import { useBookOpdMutation, useGetEnquiriesQuery, useSendIntakeLinkMutation } from '../deskApi';
import p from '@shared/web/page.module.css';

export default function FD14EnquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [bookOpen, setBookOpen] = useState(false);
  const [slotPick, setSlotPick] = useState(null);
  const [intakeLink, setIntakeLink] = useState('');

  const { data: enquiries = [], isLoading } = useGetEnquiriesQuery();
  const [bookOpd, { isLoading: booking }] = useBookOpdMutation();
  const [sendIntakeLink, { isLoading: sendingLink }] = useSendIntakeLinkMutation();

  const e = useMemo(() => enquiries.find((x) => x.id === id), [enquiries, id]);

  if (isLoading) {
    return (
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries']}
        title="Loading enquiry…"
        actions={
          <Button size="sm" block={false} variant="outline" onClick={() => navigate('/enquiries')}>
            <IconArrowLeft size={16} />
            Back to Enquiries
          </Button>
        }
      />
    );
  }

  if (!e) {
    return (
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries']}
        title="Enquiry not found"
        desc="Select an enquiry from the Enquiries list."
        actions={
          <Button size="sm" block={false} variant="outline" onClick={() => navigate('/enquiries')}>
            <IconArrowLeft size={16} />
            Back to Enquiries
          </Button>
        }
      />
    );
  }

  const confirmBook = async () => {
    if (!slotPick?.date || !slotPick?.hhmm) return;
    try {
      await bookOpd({
        enquiryId: e.id,
        startsAt: `${slotPick.date}T${slotPick.hhmm}:00+05:30`,
      }).unwrap();
      setBookOpen(false);
      toast(`Booked OPD for ${e.childName} (${formatDate(slotPick.date)} · ${slotPick.label})`);
    } catch (err) {
      toast(err?.data?.error?.message || 'Failed to book OPD slot');
    }
  };

  const handleSendLink = async () => {
    try {
      const res = await sendIntakeLink(e.id).unwrap();
      const token = res?.data?.token;
      const url = token ? `${window.location.origin}/frontdesk/q/${token}` : '';
      setIntakeLink(url);
      toast('Parent questionnaire link generated');
    } catch (err) {
      toast(err?.data?.error?.message || 'Failed to generate intake link');
    }
  };

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Enquiries', e.code || e.id]}
        title={`${e.childName} (${e.childAgeYears || '—'} yrs)`}
        desc={`${e.parentName} · ${e.parentPhone} · ${e.concern || 'General'} · ${e.source || 'Walk-in'}`}
        actions={
          <span className={p.btnRow}>
            <Button size="sm" block={false} variant="outline" onClick={() => navigate('/enquiries')}>
              <IconArrowLeft size={16} />
              Back to Enquiries
            </Button>
            <Button
              size="sm"
              block={false}
              variant="outline"
              onClick={() => navigate(`/enquiries/${e.id}/intake`)}
            >
              <IconClipboardText size={16} />
              Paper Intake
            </Button>
            <Button
              size="sm"
              block={false}
              variant="outline"
              loading={sendingLink}
              disabled={sendingLink}
              onClick={handleSendLink}
            >
              <IconLink size={16} />
              Parent Link
            </Button>
            <Button size="sm" block={false} onClick={() => setBookOpen(true)}>
              <IconCalendarPlus size={16} />
              Book OPD
            </Button>
          </span>
        }
      />

      {intakeLink ? (
        <div className={p.panel} style={{ marginBottom: 16 }}>
          <h3 className={p.pTitle}>Public Parent Questionnaire Link</h3>
          <div className={p.kv}>
            <span>Share this one-time link with the parent</span>
            <a href={intakeLink} target="_blank" rel="noreferrer" style={{ fontWeight: 700, color: 'var(--color-text-brand)' }}>
              {intakeLink}
            </a>
          </div>
        </div>
      ) : null}

      <div className={p.half}>
        <div className={p.panel}>
          <h3 className={p.pTitle}>Enquiry Summary</h3>
          <div className={p.kv}>
            <span>Code</span>
            <b>{e.code || '—'}</b>
          </div>
          <div className={p.kv}>
            <span>Stage</span>
            <Badge>{e.stage || e.status || 'working'}</Badge>
          </div>
          <div className={p.kv}>
            <span>Child</span>
            <b>
              {e.childName} ({e.childAgeYears || '—'} yrs)
            </b>
          </div>
          <div className={p.kv}>
            <span>Parent</span>
            <b>
              {e.parentName} · {e.parentPhone}
            </b>
          </div>
          <div className={p.kv}>
            <span>Concern</span>
            <b>{e.concern || '—'}</b>
          </div>
          <div className={p.kv}>
            <span>Source</span>
            <b>{e.source || '—'}</b>
          </div>
          <div className={p.kv}>
            <span>Logged on</span>
            <b>{e.createdAt ? formatDate(e.createdAt) : '—'}</b>
          </div>
        </div>

        <div className={p.panel}>
          <h3 className={p.pTitle}>Notes &amp; Intake Status</h3>
          <div className={p.kv}>
            <span>Questionnaire</span>
            <Badge>{e.intakeStatus || 'Not started'}</Badge>
          </div>
          <p className={p.muted} style={{ marginTop: 12 }}>
            {e.notes || 'No initial notes recorded.'}
          </p>
        </div>
      </div>

      <Modal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title={`Book Manpreet Ma'am · ${e.childName}`}
        width="lg"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => setBookOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              block={false}
              loading={booking}
              disabled={!slotPick?.date || !slotPick?.hhmm || booking}
              onClick={confirmBook}
            >
              Confirm booking
            </Button>
          </>
        }
      >
        <Section title="Pick a free slot" desc={`${e.parentName} (${e.parentPhone})`}>
          <Full>
            <OwnerSlotPicker value={slotPick} onChange={setSlotPick} kind="opd" />
          </Full>
        </Section>
      </Modal>
    </>
  );
}
