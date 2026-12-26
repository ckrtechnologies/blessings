import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconClockCog } from '@tabler/icons-react';
import { Badge, Button, Chip, Modal, Segmented, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import DataTable from '@shared/web/DataTable';
import { useGetAppointmentsQuery, useGetOwnerAvailabilityQuery, usePatchAppointmentMutation } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-24', title: 'OPD & PTM Calendar', path: 'appointments', section: 'Calendars', states: ['default', 'loading', 'error'] };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toIstIso = (v) => {
  if (!v) return '';
  if (v instanceof Date) return v.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const dt = new Date(v);
  return Number.isNaN(dt.getTime()) ? String(v).slice(0, 10) : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};
const toMinIst = (v) => {
  if (!v) return 9 * 60;
  const dt = new Date(v);
  if (Number.isNaN(dt.getTime())) return 9 * 60;
  const hm = dt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};
const addDays = (iso, n) => {
  const dt = new Date(`${iso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
};
const mondayOf = (iso) => {
  const dt = new Date(`${iso}T12:00:00Z`);
  const dow = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
};

export default function A24Appointments() {
  const go = useGo();
  const toast = useToast();
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [view, setView] = useState('week');
  const [statusFilter, setStatusFilter] = useState('all');
  const [anchor, setAnchor] = useState(todayIst);
  const [kindFilter, setKindFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const apptQ = useGetAppointmentsQuery(kindFilter !== 'all' ? { kind: kindFilter } : {});
  const availQ = useGetOwnerAvailabilityQuery();
  const [patchAppointment, { isLoading: saving }] = usePatchAppointmentMutation();

  const avail = availQ.data || {};
  const isSlotOpen = (col, min) => {
    const dt = new Date(`${col.key}T12:00:00Z`);
    const dow = dt.getUTCDay();
    const wd = dow === 0 ? 7 : dow;
    const hhmm = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    const checkKind = (bucket) => (bucket?.weekdays || []).includes(wd) && (bucket?.slots || []).includes(hhmm);
    if (kindFilter === 'opd') return checkKind(avail.opd);
    if (kindFilter === 'ptm') return checkKind(avail.ptm);
    return checkKind(avail.opd) || checkKind(avail.ptm);
  };

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const list = Array.isArray(apptQ.data) ? apptQ.data : apptQ.data?.items || [];

  const toIstTime = (v) => {
    if (!v) return '—';
    const dt = new Date(v);
    if (Number.isNaN(dt.getTime())) return '—';
    return dt.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const filteredList = useMemo(() => {
    const base = statusFilter === 'all' ? list : list.filter((a) => a.status === statusFilter);
    return [...base].sort((a, b) => String(b.startsAt || '').localeCompare(String(a.startsAt || '')));
  }, [list, statusFilter]);

  const listCols = [
    { key: 'code', label: 'Code', render: (r) => <b>{r.code || '—'}</b> },
    { key: 'kind', label: 'Type', render: (r) => <Badge tone={r.kind === 'ptm' ? 'warn' : 'brand'}>{String(r.kind || 'opd').toUpperCase()}</Badge> },
    { key: 'date', label: 'Date & Time', render: (r) => `${formatDate(toIstIso(r.startsAt))} · ${toIstTime(r.startsAt)}` },
    { key: 'child', label: 'Child / Student', render: (r) => <b>{r.childName || r.studentName || '—'}</b> },
    { key: 'parent', label: 'Parent', render: (r) => `${r.parentName || '—'}${r.mobile ? ` · ${r.mobile}` : ''}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'attended' ? 'success' : r.status === 'cancelled' || r.status === 'no_show' ? 'danger' : 'warn'}>
          {String(r.status || 'booked').replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button size="xs" block={false} variant="outline" onClick={(e) => { e.stopPropagation(); setSelected(r); }}>
          Update
        </Button>
      ),
    },
  ];

  const columns = useMemo(() => {
    const dates = view === 'day' ? [anchor] : weekDates;
    return dates.map((d, i) => ({
      key: d,
      title: `${WEEKDAYS[i] || new Date(`${d}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short' })} · ${formatDate(d).slice(0, 6)}`,
      sub: d === todayIst ? 'Today · OPD / PTM' : 'OPD / PTM',
      isToday: d === todayIst,
      events: list
        .filter((a) => toIstIso(a.startsAt) === d && a.status !== 'cancelled')
        .map((a) => {
          const stMin = toMinIst(a.startsAt);
          return {
            id: a.id,
            startMin: stMin,
            endMin: stMin + 30,
            title: a.childName || a.studentName || a.code || 'Appointment',
            sub: `${String(a.kind || 'opd').toUpperCase()} · ${a.status || 'booked'}`,
            tone: a.kind === 'ptm' ? 'amber' : 'green',
            meta: a,
          };
        }),
    }));
  }, [view, anchor, weekDates, list, todayIst]);

  const setOutcome = async (status) => {
    if (!selected) return;
    try {
      await patchAppointment({ id: selected.id, status }).unwrap();
      toast(`Marked appointment as ${status}`);
      setSelected(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update appointment'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
      <div className={s.calBar}>
        <div className={s.calNav}>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'day' ? -1 : -7))}><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(todayIst)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'day' ? 1 : 7))}><IconChevronRight size={16} /></Button>
          <span className={s.calTitle}>{view === 'day' ? formatDate(anchor) : `${formatDate(weekDates[0])} – ${formatDate(weekDates[5])}`}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => go('booking-settings')}>
            <IconClockCog size={15} />Availability
          </Button>
          {[['all', 'All'], ['opd', 'OPD'], ['ptm', 'PTM']].map(([val, lbl]) => (
            <Chip key={val} active={kindFilter === val} onClick={() => setKindFilter(val)}>{lbl}</Chip>
          ))}
          <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'list', label: 'List' }]} />
        </div>
      </div>

      {view === 'list' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[['all', 'All'], ['booked', 'Booked'], ['attended', 'Visited'], ['no_show', 'No Show'], ['cancelled', 'Cancelled']].map(([val, lbl]) => (
            <Chip key={val} active={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</Chip>
          ))}
        </div>
      )}

      <StateView q={apptQ} rows={5}>
        {() =>
          view === 'list' ? (
            <DataTable
              q={apptQ}
              columns={listCols}
              rows={filteredList}
              onRow={(r) => setSelected(r)}
              empty="No OPD or PTM appointments found"
            />
          ) : (
            <TimeGrid columns={columns} slotMinutes={30} minColWidth={220} isSlotOpen={isSlotOpen} onSlotClick={() => {}} onEventClick={(ev) => setSelected(ev)} />
          )
        }
      </StateView>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `${String(selected.kind || 'opd').toUpperCase()} Appointment` : 'Appointment'} size="sm">
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={s.kv}>Child / Student<b>{selected.childName || selected.studentName || '—'}</b></div>
            <div className={s.kv}>Parent<b>{selected.parentName || '—'} ({selected.mobile || '—'})</b></div>
            <div className={s.kv}>Date<b>{formatDate(toIstIso(selected.startsAt))}</b></div>
            <div className={s.kv}>Status<Badge>{selected.status}</Badge></div>
            {selected.note && <div className={s.kv}>Note<b>{selected.note}</b></div>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 6 }}>
              <Button size="xs" block={false} variant="outline" disabled={saving} onClick={() => setOutcome('attended')}>Visited</Button>
              <Button size="xs" block={false} variant="outline" disabled={saving} onClick={() => setOutcome('no_show')}>No Show</Button>
              <Button size="xs" block={false} variant="danger" disabled={saving} onClick={() => setOutcome('cancelled')}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
