// FD-07 OPD & PTM Calendar — 1:1 prototype TimeGrid + Segmented Week/Day/List views wired to deskApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconCheck, IconChevronLeft, IconChevronRight, IconUserOff, IconX } from '@tabler/icons-react';
import { Badge, Button, Modal, Segmented, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import DataTable from '@shared/web/DataTable';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetAppointmentsQuery, usePatchAppointmentMutation } from '../deskApi';
import s from '../desk.module.css';
import p from '@shared/web/page.module.css';

const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

export function FD07Appointments() {
  const navigate = useNavigate();
  const toast = useToast();
  const todayIso = useMemo(() => toIso(new Date()), []);
  const [view, setView] = useState('week');
  const [anchor, setAnchor] = useState(todayIso);
  const [kindFilter, setKindFilter] = useState('');
  const [selected, setSelected] = useState(null);

  const { data: appts = [], isLoading, error, refetch } = useGetAppointmentsQuery({
    kind: kindFilter || undefined,
  });
  const [patchAppointment, { isLoading: patching }] = usePatchAppointmentMutation();

  const weekDates = useMemo(() => {
    const mon = mondayOf(anchor);
    return Array.from({ length: 6 }, (_, i) => addDays(mon, i));
  }, [anchor]);

  const headerTitle = useMemo(() => {
    if (view === 'day') return formatDate(anchor);
    if (view === 'week') return `${formatDate(weekDates[0]).slice(0, 6)} – ${formatDate(weekDates[5])}`;
    return 'All Appointments';
  }, [view, weekDates, anchor]);

  const columns = useMemo(() => {
    const dates = view === 'day' ? [anchor] : weekDates;
    return dates.map((iso, idx) => {
      const dayAppts = appts.filter((a) => (a.scheduledOn || '').slice(0, 10) === iso);
      return {
        key: iso,
        title: `${view === 'day' ? formatDate(iso).slice(0, 6) : DAYN[idx]} · ${iso.slice(8, 10)}`,
        sub: 'OPD / PTM',
        isToday: iso === todayIso,
        events: dayAppts.map((a) => {
          const st = hhmmToMin(a.slotTime || '10:00');
          return {
            id: a.id,
            startMin: st,
            endMin: st + 30,
            title: `${(a.kind || 'opd').toUpperCase()} · ${a.childName || a.studentName || 'Family'}`,
            sub: `${a.code} · ${(a.status || 'booked').replace('_', ' ')}`,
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
      toast(`${appt.code} marked ${status.replace('_', ' ')}`);
      setSelected(null);
    } catch (err) {
      toast(err?.data?.error?.message || 'Failed to update appointment');
    }
  };

  const listCols = [
    { key: 'code', label: 'Appt', render: (r) => <b>{r.code}</b> },
    { key: 'kind', label: 'Type', render: (r) => <Badge>{(r.kind || 'opd').toUpperCase()}</Badge> },
    { key: 'childName', label: 'Child / Family', render: (r) => r.childName || r.studentName || '—' },
    { key: 'scheduledOn', label: 'Date', render: (r) => formatDate(r.scheduledOn) },
    { key: 'slotTime', label: 'Slot', render: (r) => r.slotTime || '—' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{(r.status || 'booked').replace('_', ' ')}</Badge> },
  ];

  return (
    <>
      <PageHeader
        title="OPD &amp; PTM Calendar"
        desc="Manpreet Ma'am's live OPD &amp; PTM schedule synced with Super Admin availability."
        actions={
          <div className={p.btnRow}>
            <div style={{ width: 150 }}>
              <SearchSelect
                compact
                value={kindFilter}
                onChange={setKindFilter}
                options={[
                  { value: '', label: 'All types' },
                  { value: 'opd', label: 'OPD' },
                  { value: 'ptm', label: 'PTM' },
                ]}
              />
            </div>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'week', label: 'Week' },
                { value: 'day', label: 'Day' },
                { value: 'list', label: 'List' },
              ]}
            />
          </div>
        }
      />

      {view !== 'list' ? (
        <div className={s.calBar} style={{ marginBottom: 12 }}>
          <div className={s.calNav}>
            <Button
              size="sm"
              block={false}
              variant="secondary"
              onClick={() => setAnchor((a) => addDays(a, view === 'day' ? -1 : -7))}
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
              onClick={() => setAnchor((a) => addDays(a, view === 'day' ? 1 : 7))}
            >
              <IconChevronRight size={16} />
            </Button>
          </div>
          <b className={s.calTitle}>{headerTitle}</b>
        </div>
      ) : null}

      {isLoading ? (
        <StateView status="loading" />
      ) : error ? (
        <StateView
          status="error"
          title="Could not load appointments"
          text={error?.data?.error?.message}
          onRetry={refetch}
        />
      ) : view === 'list' ? (
        <DataTable
          q={{ status: 'ready' }}
          columns={listCols}
          rows={appts}
          onRow={(r) => setSelected(r)}
          onExportCsv={() =>
            exportExcel(
              'blessings-appointments.csv',
              ['Code', 'Type', 'Child', 'Date', 'Slot', 'Status'],
              appts.map((a) => [a.code, a.kind, a.childName || a.studentName || '', a.scheduledOn, a.slotTime, a.status])
            )
          }
          onExportPdf={() =>
            exportPdf(
              'OPD & PTM Appointments',
              ['Code', 'Type', 'Child', 'Date', 'Slot', 'Status'],
              appts.map((a) => [a.code, a.kind, a.childName || a.studentName || '', a.scheduledOn, a.slotTime, a.status])
            )
          }
        />
      ) : (
        <TimeGrid
          columns={columns}
          slotMinutes={30}
          onSlotClick={() => navigate('/enquiries')}
          onEventClick={(ev) => setSelected(ev.meta)}
        />
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.code} · ${(selected.kind || 'OPD').toUpperCase()}` : ''}
        width="sm"
        footer={
          selected ? (
            <div className={p.btnRow}>
              {selected.status === 'booked' ? (
                <>
                  <Button
                    size="sm"
                    block={false}
                    loading={patching}
                    disabled={patching}
                    onClick={() => updateStatus(selected, 'arrived')}
                  >
                    <IconCheck size={15} /> Arrived
                  </Button>
                  <Button
                    size="sm"
                    block={false}
                    variant="outline"
                    loading={patching}
                    disabled={patching}
                    onClick={() => updateStatus(selected, 'no_show')}
                  >
                    <IconUserOff size={15} /> No-show
                  </Button>
                </>
              ) : null}
              {['booked', 'arrived'].includes(selected.status) ? (
                <Button
                  size="sm"
                  block={false}
                  variant="danger"
                  loading={patching}
                  disabled={patching}
                  onClick={() => updateStatus(selected, 'cancelled')}
                >
                  <IconX size={15} /> Cancel
                </Button>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className={p.files}>
            <div className={p.kv}>
              <span>Child / Family</span>
              <b>{selected.childName || selected.studentName || '—'}</b>
            </div>
            <div className={p.kv}>
              <span>Date &amp; Slot</span>
              <b>
                {formatDate(selected.scheduledOn)} · {selected.slotTime}
              </b>
            </div>
            <div className={p.kv}>
              <span>Status</span>
              <Badge>{(selected.status || 'booked').replace('_', ' ')}</Badge>
            </div>
            {selected.enquiryId ? (
              <div className={p.kv}>
                <span>Enquiry</span>
                <button
                  type="button"
                  className={p.linkBtn}
                  onClick={() => {
                    setSelected(null);
                    navigate(`/enquiries/${selected.enquiryId}`);
                  }}
                >
                  Open enquiry →
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export default FD07Appointments;
