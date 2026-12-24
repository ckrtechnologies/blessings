// A-24 OPD & PTM Calendar — 1:1 prototype TimeGrid + Segmented Week/Day/List views wired to adminApi
import { useMemo, useState } from 'react';
import { IconCheck, IconChevronLeft, IconChevronRight, IconUserOff, IconX } from '@tabler/icons-react';
import { Badge, Button, DataTable, Modal, SearchableSelect, Segmented, StateView } from '../../../shared/ui/index.js';
import PageHeader from '@shared/web/PageHeader';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetAppointmentsQuery, usePatchAppointmentMutation } from '../api.js';
import p from '@shared/web/page.module.css';

const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toIso = (x) =>
  `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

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

const hhmmToMin = (hhmm) => {
  const [h, m] = (hhmm || '10:00').split(':').map(Number);
  return (h || 10) * 60 + (m || 0);
};

export default function A24Appointments() {
  const toast = useToast();
  const todayIso = useMemo(() => toIso(new Date()), []);
  const [view, setView] = useState('Week');
  const [anchor, setAnchor] = useState(todayIso);
  const [kindFilter, setKindFilter] = useState('');
  const [selected, setSelected] = useState(null);

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const bounds = useMemo(() => {
    if (view === 'Day') return { from: anchor, to: anchor, label: formatDate(anchor) };
    if (view === 'Week') {
      return {
        from: weekDates[0],
        to: weekDates[5],
        label: `${formatDate(weekDates[0])} – ${formatDate(weekDates[5])}`,
      };
    }
    const d = parseIso(anchor);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return {
      from: toIso(first),
      to: toIso(last),
      label: first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    };
  }, [view, anchor, weekDates]);

  const { data, isLoading, isError, refetch } = useGetAppointmentsQuery({
    from: bounds.from,
    to: bounds.to,
    kind: kindFilter || undefined,
  });
  const [patchAppointment, { isLoading: patching }] = usePatchAppointmentMutation();

  const appts = useMemo(() => data?.data || [], [data]);

  const columns = useMemo(() => {
    const dates = view === 'Day' ? [anchor] : weekDates;
    return dates.map((iso, idx) => {
      const dayAppts = appts.filter((a) => (a.scheduledOn || a.startsAt || '').slice(0, 10) === iso);
      return {
        key: iso,
        title: `${view === 'Day' ? formatDate(iso).slice(0, 6) : DAYN[idx]} · ${iso.slice(8, 10)}`,
        sub: 'OPD / PTM',
        isToday: iso === todayIso,
        events: dayAppts.map((a) => {
          const timeStr = a.slotTime || (a.startsAt ? a.startsAt.slice(11, 16) : '10:00');
          const st = hhmmToMin(timeStr);
          return {
            id: a.id,
            startMin: st,
            endMin: st + 30,
            title: `${(a.kind || 'opd').toUpperCase()} · ${a.childName || a.studentName || 'Family'}`,
            sub: `${a.code || ''} · ${(a.status || 'booked').replace('_', ' ')}`,
            tone: a.status === 'cancelled' || a.status === 'no_show' ? 'amber' : a.kind === 'ptm' ? 'blue' : 'green',
            meta: a,
          };
        }),
      };
    });
  }, [view, anchor, weekDates, appts, todayIso]);

  const updateStatus = async (appt, status) => {
    try {
      await patchAppointment({ id: appt.id, status }).unwrap();
      toast(`${appt.code || 'Appointment'} marked ${status.replace('_', ' ')}`);
      setSelected(null);
    } catch (err) {
      toast(err?.data?.error?.message || 'Failed to update appointment');
    }
  };

  const listColumns = [
    { key: 'code', label: 'Appt', render: (r) => <b>{r.code}</b> },
    { key: 'kind', label: 'Type', render: (r) => <Badge>{(r.kind || 'opd').toUpperCase()}</Badge> },
    { key: 'childName', label: 'Child / Family', render: (r) => r.childName || r.studentName || '—' },
    { key: 'scheduledOn', label: 'Date', render: (r) => formatDate(r.scheduledOn || r.startsAt) },
    { key: 'slotTime', label: 'Slot', render: (r) => r.slotTime || (r.startsAt ? r.startsAt.slice(11, 16) : '—') },
    { key: 'status', label: 'Status', render: (r) => <Badge>{(r.status || 'booked').replace('_', ' ')}</Badge> },
  ];

  return (
    <>
      <PageHeader
        title="OPD &amp; PTM Calendar"
        desc="Manpreet Ma'am's OPD &amp; PTM calendar synced live with Front Desk bookings."
        actions={
          <div className={p.btnRow}>
            <div style={{ width: 150 }}>
              <SearchableSelect
                compact
                allLabel="All Types"
                value={kindFilter}
                onChange={setKindFilter}
                options={[
                  { value: 'opd', label: 'OPD' },
                  { value: 'ptm', label: 'PTM' },
                ]}
              />
            </div>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'Week', label: 'Week' },
                { value: 'Day', label: 'Day' },
                { value: 'List', label: 'List' },
              ]}
            />
          </div>
        }
      />

      {view !== 'List' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Button
            size="sm"
            block={false}
            variant="secondary"
            onClick={() => setAnchor((a) => addDays(a, view === 'Day' ? -1 : -7))}
          >
            <IconChevronLeft size={16} />
          </Button>
          <Button size="sm" block={false} variant="secondary" onClick={() => setAnchor(todayIso)}>
            Today
          </Button>
          <Button
            size="sm"
            block={false}
            variant="secondary"
            onClick={() => setAnchor((a) => addDays(a, view === 'Day' ? 1 : 7))}
          >
            <IconChevronRight size={16} />
          </Button>
          <b style={{ fontSize: 15 }}>{bounds.label}</b>
        </div>
      ) : null}

      {isLoading ? (
        <StateView status="loading" />
      ) : isError ? (
        <StateView status="error" title="Unable to load appointments" onRetry={refetch} />
      ) : view === 'List' ? (
        <DataTable
          columns={listColumns}
          rows={appts}
          exportName="blessings-admin-appointments"
          onRow={(r) => setSelected(r)}
        />
      ) : (
        <TimeGrid
          columns={columns}
          slotMinutes={30}
          onSlotClick={() => toast('Book OPD via Enquiries or Front Desk')}
          onEventClick={(ev) => setSelected(ev.meta)}
        />
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.code || ''} · ${(selected.kind || 'OPD').toUpperCase()}` : ''}
        width="sm"
        footer={
          selected ? (
            <div className={p.btnRow}>
              {selected.status === 'booked' ? (
                <>
                  <Button size="sm" block={false} loading={patching} disabled={patching} onClick={() => updateStatus(selected, 'arrived')}>
                    <IconCheck size={15} /> Arrived
                  </Button>
                  <Button size="sm" block={false} variant="outline" loading={patching} disabled={patching} onClick={() => updateStatus(selected, 'no_show')}>
                    <IconUserOff size={15} /> No-show
                  </Button>
                </>
              ) : null}
              {['booked', 'arrived'].includes(selected.status) ? (
                <>
                  <Button size="sm" block={false} loading={patching} disabled={patching} onClick={() => updateStatus(selected, 'completed')}>
                    <IconCheck size={15} /> Complete
                  </Button>
                  <Button size="sm" block={false} variant="danger" loading={patching} disabled={patching} onClick={() => updateStatus(selected, 'cancelled')}>
                    <IconX size={15} /> Cancel
                  </Button>
                </>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className={p.files}>
            <div className={p.kv}><span>Child / Family</span><b>{selected.childName || selected.studentName || '—'}</b></div>
            <div className={p.kv}><span>Date</span><b>{formatDate(selected.scheduledOn || selected.startsAt)}</b></div>
            <div className={p.kv}><span>Slot</span><b>{selected.slotTime || (selected.startsAt ? selected.startsAt.slice(11, 16) : '—')}</b></div>
            <div className={p.kv}><span>Status</span><Badge>{(selected.status || 'booked').replace('_', ' ')}</Badge></div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
