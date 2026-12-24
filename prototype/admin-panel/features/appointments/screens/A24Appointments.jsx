import { useMemo, useState } from 'react';
import { IconCheck, IconChevronLeft, IconChevronRight, IconUserOff, IconX } from '@tabler/icons-react';
import { Badge, Button, Modal, Segmented } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import { toMin } from '../../../data/content';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-24', title: 'OPD & PTM Calendar', path: 'appointments', section: 'Calendars', states: ['default', 'loading', 'empty'] };

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return toIso(d); };
const mondayOf = (iso) => { const d = parseIso(iso); const wd = d.getDay(); d.setDate(d.getDate() + (wd === 0 ? -6 : 1 - wd)); return toIso(d); };
const dayNameFromIso = (iso) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parseIso(iso).getDay()] || 'Mon';

export default function A24Appointments() {
  const toast = useToast();
  const { appointments, updateAppointmentStatus } = useProtoStore();
  const [view, setView] = useState('Week');
  const [anchor, setAnchor] = useState(TODAY_ISO);
  const [selected, setSelected] = useState(null);

  const weekStart = useMemo(() => mondayOf(anchor), [anchor]);
  const weekDays = useMemo(() => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => ({ day, date: addDays(weekStart, idx) })), [weekStart]);

  const monthDays = useMemo(() => {
    const d = parseIso(anchor);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const out = [];
    for (let x = 1; x <= last.getDate(); x += 1) {
      const cur = new Date(d.getFullYear(), d.getMonth(), x);
      if (cur.getDay() !== 0) out.push({ day: dayNameFromIso(toIso(cur)), date: toIso(cur) });
    }
    return { label: first.toLocaleString('en-IN', { month: 'long', year: 'numeric' }), days: out };
  }, [anchor]);

  const columns = useMemo(() => {
    const base = view === 'Day'
      ? [{ day: dayNameFromIso(anchor), date: anchor }]
      : view === 'Month'
        ? monthDays.days
        : weekDays;

    return base.map((x) => ({
      key: x.date,
      title: `${x.day} · ${formatDate(x.date).slice(0, 6)}`,
      sub: x.date === TODAY_ISO ? 'Today · OPD / PTM' : 'OPD / PTM',
      isToday: x.date === TODAY_ISO,
      events: (appointments || [])
        .filter((a) => a.date === x.date)
        .sort((a, b) => toMin(a.time) - toMin(b.time))
        .map((a) => {
          const stMin = toMin(a.time);
          const enMin = a.endTime ? toMin(a.endTime) : stMin + 30;
          return {
            id: a.id,
            startMin: stMin,
            endMin: Math.max(stMin + 15, enMin),
            title: `${a.kind || 'OPD'} · ${a.e?.child || 'Child'}`,
            sub: `${a.e?.parent || ''} · ${a.status}`,
            tone: a.kind === 'PTM' ? 'amber' : 'green',
            muted: ['Cancelled', 'No-show', 'Not interested'].includes(a.status),
            meta: a,
          };
        }),
    }));
  }, [view, anchor, weekDays, monthDays, appointments]);

  const setStatus = (status) => {
    if (!selected) return;
    updateAppointmentStatus(selected.id, status);
    toast(`${selected.e.child} marked ${status}`);
    setSelected(null);
  };

  return (
    <>
      <PageHeader
        title="OPD & PTM Calendar"
        desc="Manpreet Ma'am's OPD & PTM calendar synced live with Front Desk bookings."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'Year' ? -365 : view === 'Month' ? -30 : view === 'Day' ? -1 : -7))}><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(TODAY_ISO)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'Year' ? 365 : view === 'Month' ? 30 : view === 'Day' ? 1 : 7))}><IconChevronRight size={16} /></Button>
          <b style={{ marginLeft: 4 }}>
            {view === 'Year'
              ? `Year ${anchor.slice(0, 4)}`
              : view === 'Month'
                ? monthDays.label
                : view === 'Day'
                  ? formatDate(anchor)
                  : `${formatDate(weekDays[0].date)} – ${formatDate(weekDays[5].date)}`}
          </b>
        </div>
        <Segmented value={view} onChange={setView} options={['Day', 'Week', 'Month', 'Year'].map((x) => ({ value: x, label: x }))} />
      </div>

      {view === 'Year' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {Array.from({ length: 12 }, (_, mIdx) => {
            const yr = anchor.slice(0, 4);
            const ym = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
            const label = new Date(Number(yr), mIdx, 1).toLocaleDateString('en-IN', { month: 'long' });
            const items = (appointments || []).filter((a) => (a.date || '').startsWith(ym));
            const opdCnt = items.filter((a) => (a.kind || 'OPD') === 'OPD').length;
            const ptmCnt = items.filter((a) => a.kind === 'PTM').length;
            return (
              <button
                key={ym}
                type="button"
                className={s.panel}
                style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
                onClick={() => { setAnchor(`${ym}-01`); setView('Month'); }}
              >
                <b style={{ fontSize: 15 }}>{label} {yr}</b>
                <span className={s.muted}>{items.length} total · {opdCnt} OPD · {ptmCnt} PTM</span>
              </button>
            );
          })}
        </div>
      ) : view === 'Month' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
          {monthDays.days.map((d) => {
            const dayItems = (appointments || []).filter((a) => a.date === d.date);
            return (
              <div key={d.date} className={s.panel} style={{ minHeight: 96, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 12 }}>{d.day} · {formatDate(d.date).slice(0, 6)}</b>
                  {dayItems.length > 0 && <Badge>{dayItems.length}</Badge>}
                </div>
                {dayItems.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelected(a)}
                    style={{ border: 0, borderRadius: 6, padding: '4px 6px', textAlign: 'left', cursor: 'pointer', fontSize: 11, fontWeight: 600, background: a.kind === 'PTM' ? '#EDE9FE' : '#E6F4F1', color: '#0F172A' }}
                  >
                    {a.time} · {a.kind || 'OPD'} · {a.e.child}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <TimeGrid
          columns={columns}
          slotMinutes={30}
          minColWidth={135}
          onEventClick={(a) => setSelected(a)}
        />
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.kind || 'OPD'} · ${selected.e.child}` : ''}
        width="sm"
        footer={selected ? (
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => setStatus('Cancelled')}><IconX size={14} />Cancel</Button>
            <Button size="sm" block={false} variant="outline" onClick={() => setStatus('No-show')}><IconUserOff size={14} />No-show</Button>
            <Button size="sm" block={false} onClick={() => setStatus('Attended')}><IconCheck size={14} />Mark attended</Button>
          </>
        ) : null}
      >
        {selected && (
          <div className={s.files}>
            <div className={s.kv}>Date &amp; Time<b>{formatDate(selected.date)} · {selected.time}{selected.endTime ? ` – ${selected.endTime}` : ''}</b></div>
            <div className={s.kv}>Child<b>{selected.e.child} ({selected.e.concern})</b></div>
            <div className={s.kv}>Parent<b>{selected.e.parent} · {selected.e.phone}</b></div>
            <div className={s.kv}>Status<b><Badge>{selected.status}</Badge></b></div>
            {(selected.notes || selected.note) && <div className={s.kv}>Notes<b>{selected.notes || selected.note}</b></div>}
          </div>
        )}
      </Modal>
    </>
  );
}
