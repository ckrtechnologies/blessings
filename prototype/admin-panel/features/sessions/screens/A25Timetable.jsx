import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Badge, Button, Modal, Segmented } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import { WEEKDAYS, toMin } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-25', title: 'Session Calendar', path: 'timetable', section: 'Calendars', states: ['default', 'loading'] };

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return toIso(d); };
const mondayOf = (iso) => { const d = parseIso(iso); const wd = d.getDay(); d.setDate(d.getDate() + (wd === 0 ? -6 : 1 - wd)); return toIso(d); };
const dayNameFromIso = (iso) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parseIso(iso).getDay()] || 'Mon';

export default function A25Timetable() {
  const { '*': teacherParam } = useParams();
  const go = useGo();
  const { students, therapists, specialities, rooms, timetables } = useProtoStore();

  const [view, setView] = useState('Week');
  const [anchor, setAnchor] = useState(TODAY_ISO);
  const [thFilter, setThFilter] = useState(teacherParam || 'all');
  const [stFilter, setStFilter] = useState('all');
  const [rmFilter, setRmFilter] = useState('all');
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    setThFilter(teacherParam || 'all');
  }, [teacherParam]);

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };
  const therapyName = (id) => (specialities.find((sp) => sp.id === id) || {}).name || id;

  const weekStart = useMemo(() => mondayOf(anchor), [anchor]);
  const weekDays = useMemo(() => WEEKDAYS.map((day, idx) => ({ day, date: addDays(weekStart, idx) })), [weekStart]);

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

  const flat = useMemo(() => {
    const out = [];
    students.filter((c) => c.status === 'Active').forEach((c) => {
      if (stFilter !== 'all' && c.id !== stFilter) return;
      (timetables[c.id] || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          if (thFilter !== 'all' && sess.therapist !== thFilter) return;
          if (rmFilter !== 'all' && sess.room !== rmFilter) return;
          out.push({ ...sess, c, day: sess.day || dd.day });
        });
      });
    });
    return out;
  }, [students, timetables, stFilter, thFilter, rmFilter]);

  const columns = useMemo(() => {
    const base = view === 'Day'
      ? [{ day: dayNameFromIso(anchor), date: anchor }]
      : view === 'Month'
        ? monthDays.days
        : weekDays;

    return base.map((col) => ({
      key: col.date,
      title: `${col.day} · ${formatDate(col.date).slice(0, 6)}`,
      sub: col.date === TODAY_ISO ? 'Today · Sessions' : 'Sessions',
      isToday: col.date === TODAY_ISO,
      events: flat
        .filter((x) => (x.date ? x.date === col.date : x.day === col.day))
        .sort((a, b) => toMin(a.start) - toMin(b.start))
        .map((x, idx) => ({
          id: x.id || `${x.c.id}-${col.date}-${x.start}-${idx}`,
          startMin: toMin(x.start),
          endMin: Math.max(toMin(x.start) + 15, toMin(x.end)),
          title: x.c.name,
          sub: `${therapyName(x.therapy)} · ${therapistById(x.therapist).name} · ${x.room}`,
          tone: 'green',
          meta: x,
        })),
    }));
  }, [view, anchor, weekDays, monthDays, flat, specialities, therapists]);

  return (
    <>
      <PageHeader
        title="Session Calendar"
        desc="Centre-wide therapy sessions booked by Front Desk across all teachers, students, and rooms."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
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

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <SearchSelect compact allowAll allLabel="All Teachers" value={thFilter} onChange={setThFilter} options={therapists.map((t) => ({ value: t.id, label: t.name }))} />
          <SearchSelect compact allowAll allLabel="All Students" value={stFilter} onChange={setStFilter} options={students.map((c) => ({ value: c.id, label: c.name }))} />
          <SearchSelect compact allowAll allLabel="All Rooms" value={rmFilter} onChange={setRmFilter} options={rooms.map((r) => ({ value: r.name, label: r.name }))} />
          <Segmented value={view} onChange={setView} options={['Day', 'Week', 'Month', 'Year'].map((x) => ({ value: x, label: x }))} />
        </div>
      </div>

      {view === 'Year' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {Array.from({ length: 12 }, (_, mIdx) => {
            const yr = anchor.slice(0, 4);
            const ym = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
            const label = new Date(Number(yr), mIdx, 1).toLocaleDateString('en-IN', { month: 'long' });
            const items = flat.filter((x) => !x.date || x.date.startsWith(ym));
            const hrs = Math.round(items.reduce((sum, x) => sum + (Number(x.hours) || 0), 0) * 10) / 10;
            return (
              <button
                key={ym}
                type="button"
                className={s.panel}
                style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
                onClick={() => { setAnchor(`${ym}-01`); setView('Month'); }}
              >
                <b style={{ fontSize: 15 }}>{label} {yr}</b>
                <span className={s.muted}>{items.length} sessions · {hrs} hrs</span>
              </button>
            );
          })}
        </div>
      ) : view === 'Month' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
          {monthDays.days.map((d) => {
            const dayItems = flat.filter((x) => (x.date ? x.date === d.date : x.day === d.day));
            return (
              <div key={d.date} className={s.panel} style={{ minHeight: 96, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 12 }}>{d.day} · {formatDate(d.date).slice(0, 6)}</b>
                  {dayItems.length > 0 && <Badge>{dayItems.length}</Badge>}
                </div>
                {dayItems.map((x, idx) => (
                  <button
                    key={`${x.c.id}-${x.start}-${idx}`}
                    type="button"
                    onClick={() => setDetail(x)}
                    style={{ border: 0, borderRadius: 6, padding: '4px 6px', textAlign: 'left', cursor: 'pointer', fontSize: 11, fontWeight: 600, background: '#E6F4F1', color: '#0F172A' }}
                  >
                    {x.start} · {x.c.name} ({therapistById(x.therapist).name})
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
          minColWidth={145}
          onEventClick={(x) => setDetail(x)}
        />
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.c.name} · Session Details` : ''}
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setDetail(null)}>Close</Button><Button size="sm" block={false} onClick={() => { const id = detail.c.id; setDetail(null); go(`student/${id}`); }}>Open Student 360</Button></>}
      >
        {detail && (
          <div className={s.files}>
            <div className={s.kv}>Date<b>{detail.date ? formatDate(detail.date) : detail.day}</b></div>
            <div className={s.kv}>Time<b>{detail.start} – {detail.end} ({detail.hours} hrs)</b></div>
            <div className={s.kv}>Therapy<b><Badge>{therapyName(detail.therapy)}</Badge></b></div>
            <div className={s.kv}>Teacher<b>{therapistById(detail.therapist).name}</b></div>
            <div className={s.kv}>Room<b>{detail.room}</b></div>
            {detail.assignment && <div className={s.kv}>Assignment<b>{detail.assignment}</b></div>}
          </div>
        )}
      </Modal>
    </>
  );
}
