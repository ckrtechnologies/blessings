import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconClipboardText } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-29', title: 'Enquiry Detail', path: 'enquiry', section: 'Students', navId: 'A-03', states: ['default'] };

export default function A29EnquiryDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const { enquiries, appointments, intakes, intakeStatus } = useProtoStore();

  const enq = useMemo(() => enquiries.find((e) => e.id === id) || enquiries[0], [enquiries, id]);

  if (!enq) {
    return (
      <PageHeader
        crumbs={['Enquiries']}
        title="Enquiry not found"
        desc="Select an enquiry from the Enquiries list."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back</Button>}
      />
    );
  }

  const stage = enq.stage || (enq.status === 'Converted' ? 'Won' : enq.status === 'Not interested' ? 'Lost' : 'Working');
  const opd = appointments.find((a) => a.e?.id === enq.id || (a.e?.child === enq.child && a.e?.phone === enq.phone));
  const intake = intakes[enq.id] || null;
  const iStatus = intakeStatus[enq.id] || 'Not started';

  return (
    <>
      <PageHeader
        crumbs={['Enquiries', enq.child]}
        title={enq.child}
        desc={`${enq.id} · ${enq.age} yrs · ${enq.concern} · Logged ${enq.date ? formatDate(enq.date) : '—'}`}
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back to Enquiries</Button><Button size="sm" block={false} onClick={() => go(`intake/${enq.id}`)}><IconClipboardText size={16} />View Intake</Button></span>}
      />

      <div className={s.half}>
        <div className={s.panel}>
          <h3 className={s.pTitle}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Avatar id={enq.avatar || enq.id} name={enq.child} size="md" ring />
              Enquiry Profile
            </span>
            <Badge>{stage}</Badge>
          </h3>
          <div className={s.kv}>Child<b>{enq.child} ({enq.age} yrs)</b></div>
          <div className={s.kv}>Concern<b>{enq.concern}</b></div>
          <div className={s.kv}>Parent<b>{enq.parent}</b></div>
          <div className={s.kv}>Mobile<b>{enq.phone}</b></div>
          <div className={s.kv}>Source<b>{enq.source || 'Walk-in'}</b></div>
          <div className={s.kv}>OPD Appointment<b>{opd ? `${formatDate(opd.date)} · ${opd.time} (${opd.status})` : 'Not booked'}</b></div>
          <div className={s.kv}>Intake Questionnaire<b><Badge>{iStatus}</Badge></b></div>
          {intake?.diagnosis && <div className={s.kv}>Intake Diagnosis<b>{intake.diagnosis}</b></div>}
          {enq.notes && <div className={s.kv}>Initial Note<b>{enq.notes}</b></div>}
        </div>

        <div className={s.panel}>
          <h3 className={s.pTitle}>Interaction Timeline ({(enq.interactions || []).length})<small>Newest first</small></h3>
          {(enq.interactions || []).length ? (
            <div className={s.files}>
              {enq.interactions.map((it) => (
                <div key={it.id} className={s.kv}>
                  <span><Badge>{it.channel}</Badge> {it.note}</span>
                  <span className={s.muted}>{it.at} · {it.by}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className={s.muted}>No interactions logged yet.</p>
          )}
        </div>
      </div>
    </>
  );
}
