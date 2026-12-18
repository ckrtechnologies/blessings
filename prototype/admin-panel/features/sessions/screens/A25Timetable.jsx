import { useMemo, useState } from 'react';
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

export const meta = { id: 'A-25', title: 'Session Calendar', path: 'timetable', section: 'Sessions', states: ['default', 'loading'] };

const BASE_SLOTS = ['9:00 am', '10:00 am', '11:00 am', '12:00 pm', '2:00 pm', '3:00 pm', '4:00 pm', '5:00 pm'];
const TODAY_ISO = new Date().toISOString().slice(0, 10);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseIso(iso); d.setDate(d.getDate() + n); return toIso(d); };
const mondayOf = (iso) => { const d = parseIso(iso); const wd = d.getDay(); d.setDate(d.getDate() + (wd === 0 ? -6 : 1 - wd)); return toIso(d); };
const dayNameFromIso = (iso) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][parseIso(iso).getDay()] || 'Mon';

export default function A25Timetable() {
  const go = useGo();
  const { students, therapists, specialities, rooms, timetables } = useProtoStore();

  const [view, setView] = useState('Week');
  const [anchor, setAnchor] = useState(TODAY_ISO);
  const [thFilter, setThFilter] = useState('all');
  const [stFilter, setStFilter] = useState('all');
  const [rmFilter, setRmFilter] = useState('all');
  const [detail, setDetail] = useState(null);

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

  const columns = useMemo(() => {
    if (view === 'Day') return [{ key: anchor, day: dayNameFromIso(anchor), date: anchor, title: `${dayNameFromIso(anchor)} · ${formatDate(anchor).slice(0, 6)}`, sub: 'Sessions' }];
    if (view === 'Month') return monthDays.days.map((x) => ({ key: x.date, day: x.day, date: x.date, title: `${x.day} · ${formatDate(x.date).slice(0, 6)}`, sub: '' }));
    return weekDays.map((x) => ({ key: x.date, day: x.day, date: x.date, title: `${x.day} · ${formatDate(x.date).slice(0, 6)}`, sub: 'Sessions' }));
  }, [view, anchor, weekDays, monthDays]);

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

  const cardsForCol = (col) => {
    return flat
      .filter((x) => (x.date ? x.date === col.date : x.day === col.day))
      .sort((a, b) => toMin(a.start) - toMin(b.start))
      .map((x, idx) => ({
        id: x.id || `${x.c.id}-${col.date}-${x.start}-${idx}`,
        start: x.start,
        end: x.end,
        title: `${x.c.name} · ${x.start}–${x.end}`,
        sub: `${therapyName(x.therapy)} · ${therapistById(x.therapist).name} · ${x.room}`,
        tone: 'teal',
        raw: x,
      }));
  };

  return (
    <>
      <PageHeader
        title="Session Calendar"
        desc="Centre-wide therapy timetable across all teachers, students, and rooms."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'Day' ? -1 : -7))}><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(TODAY_ISO)}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, view === 'Day' ? 1 : 7))}><IconChevronRight size={16} /></Button>
          <b style={{ marginLeft: 4 }}>{view === 'Month' ? monthDays.label : `${formatDate(weekDays[0].date)} – ${formatDate(weekDays[5].date)}`}</b>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <SearchSelect compact allowAll allLabel="All Teachers" value={thFilter} onChange={setThFilter} options={therapists.map((t) => ({ value: t.id, label: t.name }))} />
          <SearchSelect compact allowAll allLabel="All Students" value={stFilter} onChange={setStFilter} options={students.map((c) => ({ value: c.id, label: c.name }))} />
          <SearchSelect compact allowAll allLabel="All Rooms" value={rmFilter} onChange={setRmFilter} options={rooms.map((r) => ({ value: r.name, label: r.name }))} />
          <Segmented value={view} onChange={setView} options={['Day', 'Week', 'Month']} />
        </div>
      </div>

      <TimeGrid
        columns={columns}
        slots={BASE_SLOTS}
        cardsForCol={cardsForCol}
        onCardClick={(card) => setDetail(card.raw)}
      />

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
