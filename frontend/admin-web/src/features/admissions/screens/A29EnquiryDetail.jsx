import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconClipboardText, IconSend, IconUserPlus } from '@tabler/icons-react';
import { Badge, Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import {
  useAddEnquiryInteractionMutation,
  useGetEnquiriesQuery,
  useGetEnquiryInteractionsQuery,
  usePatchEnquiryMutation,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-29', title: 'Enquiry Detail', path: 'enquiry', section: 'Students', navId: 'A-03', states: ['default'] };

export default function A29EnquiryDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const enqQ = useGetEnquiriesQuery();
  const intQ = useGetEnquiryInteractionsQuery(id, { skip: !id });
  const [patchEnquiry, { isLoading: patching }] = usePatchEnquiryMutation();
  const [addInteraction, { isLoading: adding }] = useAddEnquiryInteractionMutation();
  const [note, setNote] = useState('');

  const list = Array.isArray(enqQ.data) ? enqQ.data : enqQ.data?.items || [];
  const e = list.find((item) => item.id === id) || null;
  const interactions = Array.isArray(intQ.data) ? intQ.data : intQ.data?.items || [];

  const handleStage = async (status) => {
    try {
      await patchEnquiry({ id: e.id, status }).unwrap();
      toast(`Updated enquiry stage to ${status.replace(/_/g, ' ')}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update stage'));
    }
  };

  const handleAddNote = async (ev) => {
    ev.preventDefault();
    if (!note.trim()) return;
    try {
      await addInteraction({ id: e.id, channel: 'note', summary: note.trim() }).unwrap();
      setNote('');
      toast('Added interaction note');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save note'));
    }
  };

  return (
    <StateView q={enqQ} rows={4}>
      {() =>
        !e ? (
          <div className={s.panel}>
            <p className={s.muted}>Enquiry not found.</p>
            <Button size="sm" block={false} onClick={() => go('enquiries')}>Back to Enquiries</Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <PageHeader
              root="Admin"
              crumbs={['Enquiries', e.code || e.childName]}
              desc={`${e.childName} · ${e.childAge} yrs · Parent: ${e.parentName} (${e.mobile})`}
              actions={
                <span className={s.btnRow}>
                  <Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}>
                    <IconArrowLeft size={15} />Back
                  </Button>
                  <Button size="sm" block={false} variant="outline" onClick={() => go(`intake/${e.id}`)}>
                    <IconClipboardText size={15} />Intake Form
                  </Button>
                  {e.status !== 'admitted' && (
                    <Button size="sm" block={false} onClick={() => go(`admit?enquiryId=${e.id}`)}>
                      <IconUserPlus size={15} />Admit Student
                    </Button>
                  )}
                </span>
              }
            />

            <div className={s.half}>
              <div className={s.panel}>
                <h3 className={s.pTitle}>
                  <span>Enquiry Overview</span>
                  <Badge>{String(e.status || '').replace(/_/g, ' ')}</Badge>
                </h3>
                <div className={s.kv}>Code<b>{e.code}</b></div>
                <div className={s.kv}>Child<b>{e.childName} ({e.childAge} yrs)</b></div>
                <div className={s.kv}>Parent<b>{e.parentName}</b></div>
                <div className={s.kv}>Mobile<b>{e.mobile}</b></div>
                <div className={s.kv}>Concern<b>{e.concern}</b></div>
                <div className={s.kv}>Source<b>{e.source}</b></div>
                <div className={s.kv}>Logged<b>{formatDate(e.createdAt)}</b></div>
                {e.status !== 'admitted' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                    <Button size="xs" block={false} variant="outline" disabled={patching} onClick={() => handleStage('follow_up')}>Mark Follow Up</Button>
                    <Button size="xs" block={false} variant="danger" disabled={patching} onClick={() => handleStage('not_interested')}>Not Interested</Button>
                  </div>
                )}
              </div>

              <div className={s.panel}>
                <h3 className={s.pTitle}>Interaction Log ({interactions.length})</h3>
                <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <div style={{ flex: 1 }}>
                    <Input placeholder="Log call summary or follow-up note…" value={note} onChange={(ev) => setNote(ev.target.value)} />
                  </div>
                  <Button type="submit" size="sm" block={false} loading={adding} disabled={adding || !note.trim()}>
                    <IconSend size={14} />Add
                  </Button>
                </form>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {interactions.length === 0 ? (
                    <p className={s.muted} style={{ margin: 0 }}>No interactions logged yet.</p>
                  ) : (
                    interactions.map((it) => (
                      <div key={it.id} className={s.kv}>
                        <span>{it.summary || it.notes}</span>
                        <small className={s.muted}>{formatDate(it.createdAt)}</small>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      }
    </StateView>
  );
}
