import { useMemo, useState } from 'react';
import { IconPlus, IconCheck, IconCalendarRepeat, IconX, IconUserOff, IconChevronLeft, IconChevronRight, IconTrash } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal, Segmented, StateView } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatIntakeStatus } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { useGetOwnerAvailabilityQuery } from '../../../store/deskApi';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import { ownerAvailability, toMin } from '../../../data/content';
import OwnerSlotPicker from '../OwnerSlotPicker';
import useGo from '../../../hooks/useGo';
import s from '../../desk.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-07', title: 'OPD/PTM Calendar', path: 'appointments', section: 'Enquiries', states: ['default', 'loading', 'error'] };
const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TODAY_ISO = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
};
const mondayOf = (iso) => {
  const d = parseIso(iso);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return toIso(d);
};
const to24h = (t) => {
  const m = toMin(t);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const from24h = (hhmm) => {
  const [h0, m] = (hhmm || '10:00').split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};
const fmtRange = (start, mins = 30) => {
  const st = toMin(start);
  const en = st + mins;
  const f = (m) => {
    let h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${String(min).padStart(2, '0')} ${ap}`;
  };
  return `${start.replace(/ (am|pm)/, '')} – ${f(en)}`;
};

export default function FD07Appointments() {
  const go = useGo();
  const toast = useToast();
  const { appointments: list, enquiries, students, intakeStatus, updateAppointment, deleteAppointment, addEnquiry, deleteEnquiry, bookEnquiryAppointment, bookPtmAppointment } = useProtoStore();
  const [view, setView] = useState('week');
  const [anchor, setAnchor] = useState(TODAY_ISO);
  const [open, setOpen] = useState(null);
  const [move, setMove] = useState(false);
  const [resched, setResched] = useState({ date: TODAY_ISO, time: '12:30 pm' });
  const [quickBook, setQuickBook] = useState(null); // { date, start24, end24, kind, opdMode, note }
  const [quickTarget, setQuickTarget] = useState('');
  const [walkin, setWalkin] = useState({ child: '', age: '4', parent: '', phone: '', concern: 'Speech delay', source: 'Walk-in' });

  const availQ = useGetOwnerAvailabilityQuery();
  const avail = availQ.data || {};
  const isSlotOpen = (col, min) => {
    const dateIso = col?.key || col;
    if (!dateIso || (!avail.opd && !avail.ptm)) return true;
    const dt = new Date(`${dateIso}T12:00:00Z`);
    const dow = dt.getUTCDay();
    const wd = dow === 0 ? 7 : dow;
    const hhmm = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    const checkKind = (bucket) => (bucket?.weekdays || []).includes(wd) && (bucket?.slots || []).includes(hhmm);
    return checkKind(avail.opd) || checkKind(avail.ptm);
  };

  const isDateTimeOpenForKind = (dateIso, hhmm24, kind) => {
    const bucket = kind === 'PTM' ? avail.ptm : avail.opd;
    if (!bucket || (!bucket.weekdays?.length && !bucket.slots?.length)) return true;
    const dt = new Date(`${dateIso}T12:00:00Z`);
    const dow = dt.getUTCDay();
    const wd = dow === 0 ? 7 : dow;
    return (bucket.weekdays || []).includes(wd) && (bucket.slots || []).includes(String(hhmm24).slice(0, 5));
  };

  const q = useMockQuery(() => list, [list]);

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const activeDayName = useMemo(() => {
    const dow = parseIso(anchor).getDay();
    return DAYN[(dow + 6) % 7] || 'Mon';
  }, [anchor]);

  const timeRows = useMemo(() => {
    const custom = list.filter((a) => weekDates.includes(a.date)).map((a) => a.time);
    return Array.from(new Set([...ownerAvailability.slots, ...custom])).sort((a, b) => toMin(a) - toMin(b));
  }, [list, weekDates]);

  const monthCells = useMemo(() => {
    const ref = parseIso(anchor);
    const first = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const startIso = mondayOf(toIso(first));
    return Array.from({ length: 35 }, (_, i) => {
      const iso = addDays(startIso, i);
      const d = parseIso(iso);
      return { iso, dayNum: d.getDate(), inMonth: d.getMonth() === ref.getMonth(), isSun: d.getDay() === 0 };
    });
  }, [anchor]);

  const headerTitle = useMemo(() => {
    if (view === 'day') return `${activeDayName} · ${formatDate(anchor)}`;
    if (view === 'week') {
      return `${formatDate(weekDates[0]).slice(0, 6)} – ${formatDate(weekDates[5])}`;
    }
    return parseIso(anchor).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  }, [view, weekDates, anchor, activeDayName]);

  const openEnquiries = useMemo(
    () => enquiries.filter((e) => (e.stage || 'Working') === 'Working' && e.status !== 'Appointment booked'),
    [enquiries]
  );

  const setStatus = async (status, msg) => {
    try {
      await updateAppointment(open.id, { status });
      setOpen(null);
      toast(msg || `Marked ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update appointment'));
    }
  };

  const saveReschedule = async () => {
    try {
      await updateAppointment(open.id, { date: resched.date, time: resched.time, status: 'Booked' });
      setMove(false);
      setOpen(null);
      toast(`Rescheduled to ${formatDate(resched.date)}, ${resched.time} · parent informed`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to reschedule appointment'));
    }
  };

  const startQuickBook = (date, time) => {
    const start24 = to24h(time);
    const min = toMin(time);
    if (!isSlotOpen(date, min)) {
      toast.error(`Closed slot: Manpreet Ma'am is not available at ${time} on ${formatDate(date)}.`);
      return;
    }
    const defaultKind = openEnquiries.length || !students.length ? 'OPD' : 'PTM';
    const opdMode = openEnquiries.length ? 'existing' : 'new';
    const endMins = min + 30;
    const end24 = `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;
    setQuickTarget(defaultKind === 'OPD' ? (openEnquiries[0]?.id || '') : (students[0]?.id || ''));
    setWalkin({ child: '', age: '4', parent: '', phone: '', concern: 'Speech delay', source: 'Walk-in' });
    setQuickBook({ date, start24, end24, kind: defaultKind, opdMode, note: '' });
  };

  const switchQuickKind = (kind) => {
    setQuickBook((b) => ({ ...b, kind }));
    setQuickTarget(kind === 'OPD' ? (openEnquiries[0]?.id || '') : (students[0]?.id || ''));
  };

  const canConfirmQuick = quickBook && (
    quickBook.kind === 'PTM'
      ? !!quickTarget
      : quickBook.opdMode === 'new'
        ? !!(walkin.child.trim() && walkin.parent.trim() && walkin.phone.trim())
        : !!quickTarget
  );

  const confirmQuickBook = async () => {
    if (!canConfirmQuick) return;
    if (quickBook.date < TODAY_ISO) {
      toast.error('Cannot book an appointment in the past');
      return;
    }
    if (!isDateTimeOpenForKind(quickBook.date, quickBook.start24, quickBook.kind)) {
      toast.error(`${quickBook.kind} slot ${from24h(quickBook.start24)} on ${formatDate(quickBook.date)} is outside Manpreet Ma'am's ${quickBook.kind} availability.`);
      return;
    }
    const time = from24h(quickBook.start24);
    const endTime = quickBook.end24 ? from24h(quickBook.end24) : '';
    try {
      if (quickBook.kind === 'PTM') {
        await bookPtmAppointment({ studentId: quickTarget, date: quickBook.date, time, endTime, note: quickBook.note });
        const st = students.find((x) => x.id === quickTarget);
        toast(`Booked PTM for ${st?.name || 'student'} with Manpreet Ma'am · ${formatDate(quickBook.date)} ${time}`);
      } else if (quickBook.opdMode === 'new') {
        const newId = await addEnquiry({ ...walkin, notes: quickBook.note });
        try {
          await bookEnquiryAppointment(newId, { date: quickBook.date, time, endTime, note: quickBook.note });
        } catch (bookErr) {
          await deleteEnquiry(newId).catch(() => {});
          throw bookErr;
        }
        toast(`Created enquiry ${newId} & booked OPD for ${walkin.child} · ${formatDate(quickBook.date)} ${time}`);
      } else {
        await bookEnquiryAppointment(quickTarget, { date: quickBook.date, time, endTime, note: quickBook.note });
        const enq = enquiries.find((x) => x.id === quickTarget);
        toast(`Booked OPD for ${enq?.child || 'enquiry'} with Manpreet Ma'am · ${formatDate(quickBook.date)} ${time}`);
      }
      setQuickBook(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to book slot'));
    }
  };

  const stepNav = (dir) => {
    if (view === 'day') {
      setAnchor(addDays(anchor, dir));
    } else if (view === 'week') {
      setAnchor(addDays(anchor, dir * 7));
    } else {
      const d = parseIso(anchor);
      d.setMonth(d.getMonth() + dir);
      setAnchor(toIso(d));
    }
  };

  return (
    <>
      <PageHeader
        title="OPD/PTM Calendar"
        desc="Manpreet Ma'am's OPD & Parent-Teacher Meetings (PTM) · Mon–Sat · click any free slot to book"
        actions={<Button size="sm" block={false} onClick={() => startQuickBook(TODAY_ISO, ownerAvailability.slots[0])}><IconPlus size={18} />Book OPD / PTM</Button>}
      />

      <div className={s.calBar}>
        <div className={s.calNav}>
          <Button size="sm" block={false} variant="outline" onClick={() => stepNav(-1)} aria-label="Previous"><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(TODAY_ISO)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => stepNav(1)} aria-label="Next"><IconChevronRight size={16} /></Button>
          <span className={s.calTitle}>{headerTitle}</span>
        </div>
        <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
      </div>

      <StateView q={q} rows={5}>{(all) => {
        const toCol = (d, label) => ({
          key: d,
          title: `${label} · ${formatDate(d).slice(0, 6)}`,
          sub: d === TODAY_ISO ? 'Today · OPD / PTM' : 'OPD / PTM',
          isToday: d === TODAY_ISO,
          events: all
            .filter((a) => a.date === d)
            .map((a) => {
              const startMin = toMin(a.time);
              const endMin = a.endTime ? toMin(a.endTime) : startMin + ownerAvailability.mins;
              return {
                id: a.id,
                startMin,
                endMin: Math.max(startMin + 15, endMin),
                title: `${a.kind || 'OPD'} · ${a.e.child}`,
                sub: `${a.e.parent} · ${a.status}`,
                avatarId: a.e.id,
                avatarName: a.e.child,
                tone: a.kind === 'PTM' ? 'amber' : 'green',
                muted: ['Cancelled', 'No-show', 'Not interested'].includes(a.status),
                meta: a,
              };
            }),
        });

        if (view === 'day' || view === 'week') {
          const cols = view === 'day'
            ? [toCol(anchor, activeDayName)]
            : weekDates.map((d, i) => toCol(d, DAYN[i]));
          return (
            <TimeGrid
              columns={cols}
              slotMinutes={30}
              isSlotOpen={isSlotOpen}
              onSlotClick={(col, timeStr) => startQuickBook(col.key, timeStr)}
              onEventClick={(a) => { setOpen(a); setMove(false); setResched({ date: a.date, time: a.time }); }}
              onEventDrop={async (a, newDate, newTime) => {
                if (a.date === newDate && a.time === newTime) return;
                if (!isDateTimeOpenForKind(newDate, to24h(newTime), a.kind || 'OPD')) {
                  toast.error(`${a.kind || 'OPD'} slot ${newTime} on ${formatDate(newDate)} is closed in Owner Availability.`);
                  return;
                }
                try {
                  await updateAppointment(a.id, { date: newDate, time: newTime });
                  toast(`Rescheduled ${a.e.child} to ${formatDate(newDate)} · ${newTime}`);
                } catch (err) {
                  toast(err?.data?.error?.message || 'Unable to reschedule slot');
                }
              }}
              onResizeEnd={(a, newEnd) => { updateAppointment(a.id, { endTime: newEnd }); toast(`Updated ${a.e.child} until ${newEnd}`); }}
            />
          );
        }

        return (
          <div className={s.mGrid}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dn) => (
              <div key={dn} className={s.mHead}>{dn}</div>
            ))}
            {monthCells.map((c) => {
              const dayAppts = all.filter((a) => a.date === c.iso);
              return (
                <button
                  key={c.iso}
                  className={[s.mCell, !c.inMonth || c.isSun ? s.mCellOut : ''].join(' ')}
                  onClick={() => { setAnchor(c.iso); setView('day'); }}
                >
                  <span className={[s.mNum, c.iso === TODAY_ISO ? s.mNumOn : ''].join(' ')}>
                    <span>{c.dayNum}</span>
                    {c.iso === TODAY_ISO && <Badge>Today</Badge>}
                  </span>
                  {dayAppts.map((a) => (
                    <span key={a.id} className={[s.appt, a.kind === 'PTM' ? s.apptReq : '', ['Cancelled', 'No-show', 'Not interested'].includes(a.status) ? s.apptX : ''].join(' ')}>
                      <b>{a.kind || 'OPD'} · {a.time}</b> {a.e.child}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
        );
      }}</StateView>

      <Modal open={!!open} onClose={() => { setOpen(null); setMove(false); }} title={open ? `${open.code ? `${open.code} · ` : ''}${open.e.child}` : ''} width={move ? 'lg' : 'md'}
        footer={open ? (move ? <Button size="sm" block={false} onClick={saveReschedule}>Save new slot</Button> : <>
          <Button size="sm" block={false} variant="danger" onClick={() => { deleteAppointment(open.id); setOpen(null); toast('Appointment deleted'); }}><IconTrash size={16} />Delete</Button>
          {open.status === 'Booked' && <>
            <Button size="sm" block={false} variant="outline" onClick={() => setStatus('Cancelled', 'Appointment cancelled · slot freed')}><IconX size={16} />Cancel</Button>
            <Button size="sm" block={false} onClick={() => setMove(true)}><IconCalendarRepeat size={16} />Reschedule</Button>
          </>}
        </>) : null}>
        {open && (move ? (
          <OwnerSlotPicker appointments={list} value={resched} onChange={setResched} />
        ) : <>
          <div className={p.kv}>Type<b><Badge>{open.kind === 'PTM' ? 'Parent-Teacher Meeting (PTM)' : 'OPD (New Enquiry)'}</Badge></b></div>
          <div className={p.kv}>With<b>Manpreet Ma'am</b></div>
          <div className={p.kv}>When<b>{formatDate(open.date)} · {open.time}{open.endTime ? ` – ${open.endTime}` : ''}</b></div>
          <div className={p.kv}>Child<b>{open.e.child}{open.e.age ? ` · ${open.e.age} yrs` : ''}{open.e.concern ? ` · ${open.e.concern}` : ''}</b></div>
          <div className={p.kv}>Parent<b>{open.e.parent} · {open.e.phone}</b></div>
          {open.kind !== 'PTM' && <>
            <div className={p.kv}>Enquiry<b>{open.e.code || open.e.child}{open.e.source ? ` · ${open.e.source}` : ''} {open.enquiryId && <Button size="sm" block={false} variant="ghost" onClick={() => go(`enquiry/${open.enquiryId}`)}>Open 360</Button>}</b></div>
            <div className={p.kv}>Questionnaire<b><Badge>{formatIntakeStatus(intakeStatus[open.e.id])}</Badge> <Button size="sm" block={false} variant="ghost" onClick={() => go(`intake/${open.e.id}`)}>Open</Button></b></div>
          </>}
          {open.studentId && (
            <div className={p.kv}>Student Profile<b><Button size="sm" block={false} variant="outline" onClick={() => go(`student/${open.studentId}`)}>Open Student 360</Button></b></div>
          )}
          {open.note && <div className={p.kv}>Note<b>{open.note}</b></div>}
          <div className={p.kv}>Status<b><Badge>{open.status}</Badge></b></div>
        </>)}
      </Modal>

      <Modal open={!!quickBook} onClose={() => setQuickBook(null)} title={quickBook ? `Book Manpreet Ma'am · ${formatDate(quickBook.date)}` : ''} width="md"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setQuickBook(null)}>Cancel</Button><Button size="sm" block={false} disabled={!canConfirmQuick} onClick={confirmQuickBook}>Confirm booking</Button></>}>
        {quickBook && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Segmented
              value={quickBook.kind}
              onChange={switchQuickKind}
              options={[
                { value: 'OPD', label: `OPD · Enquiry (${openEnquiries.length})` },
                { value: 'PTM', label: `PTM · Student (${students.length})` },
              ]}
            />
            {quickBook.kind === 'OPD' ? (
              <>
                <div className={s.days}>
                  <Chip active={quickBook.opdMode === 'existing'} onClick={() => setQuickBook((b) => ({ ...b, opdMode: 'existing' }))}>Existing enquiry ({openEnquiries.length})</Chip>
                  <Chip active={quickBook.opdMode === 'new'} onClick={() => setQuickBook((b) => ({ ...b, opdMode: 'new' }))}>+ New walk-in / enquiry</Chip>
                </div>
                {quickBook.opdMode === 'new' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <Input label="Child's name *" value={walkin.child} onChange={(e) => setWalkin((w) => ({ ...w, child: e.target.value }))} placeholder="e.g. Aarav Verma" />
                    <Input label="Age (yrs) *" type="number" value={walkin.age} onChange={(e) => setWalkin((w) => ({ ...w, age: e.target.value }))} />
                    <Input label="Parent's name *" value={walkin.parent} onChange={(e) => setWalkin((w) => ({ ...w, parent: e.target.value }))} placeholder="e.g. Neha Verma" />
                    <Input label="Mobile *" prefix="+91" value={walkin.phone} onChange={(e) => setWalkin((w) => ({ ...w, phone: e.target.value }))} placeholder="98120 11223" />
                    <SearchSelect label="Concern" value={walkin.concern} onChange={(v) => setWalkin((w) => ({ ...w, concern: v }))} options={['Speech delay', 'Attention difficulty', 'Learning difficulty', 'Developmental delay', 'Sensory needs', 'Other'].map((c) => ({ value: c, label: c }))} />
                    <SearchSelect label="Source" value={walkin.source} onChange={(v) => setWalkin((w) => ({ ...w, source: v }))} options={['Walk-in', 'Phone call', 'YouTube', 'Instagram', 'Referral (doctor)', 'Referral (parent)'].map((c) => ({ value: c, label: c }))} />
                  </div>
                ) : (
                  <SearchSelect
                    label="Select enquiry"
                    value={quickTarget}
                    onChange={setQuickTarget}
                    searchPlaceholder="Search by child, parent, phone or ID…"
                    options={openEnquiries.map((e) => ({ value: e.id, label: `${e.child} (${e.age} yrs)`, sub: `${e.parent} · ${e.phone} · ${e.concern}` }))}
                  />
                )}
              </>
            ) : (
              <SearchSelect
                label="Select student / parent"
                value={quickTarget}
                onChange={setQuickTarget}
                searchPlaceholder="Search by student, admission no., parent or phone…"
                options={students.map((st) => ({ value: st.id, label: `${st.adm} · ${st.name} (${st.age} yrs)`, sub: `${st.parent} · ${st.phone}` }))}
              />
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
              <Input label="Date" type="date" value={quickBook.date} onChange={(e) => setQuickBook((b) => ({ ...b, date: e.target.value }))} />
              <Input label="Start time" type="time" value={quickBook.start24} onChange={(e) => setQuickBook((b) => ({ ...b, start24: e.target.value }))} />
              <Input label="End time" type="time" value={quickBook.end24} onChange={(e) => setQuickBook((b) => ({ ...b, end24: e.target.value }))} />
            </div>
            <Input label="Meeting note (optional)" value={quickBook.note} onChange={(e) => setQuickBook((b) => ({ ...b, note: e.target.value }))} placeholder={quickBook.kind === 'PTM' ? 'e.g. Monthly progress review with therapist' : 'e.g. Initial OPD assessment'} />
          </div>
        )}
      </Modal>
    </>
  );
}
