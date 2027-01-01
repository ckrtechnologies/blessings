import { useMemo, useState } from 'react';
import { IconCalendarOff, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Chip, Input, ListRow, SectionTitle, StateView, getAvatarUrl } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate, monthLabel } from '@shared/utils/format';
import useChild from '../../../hooks/useChild';
import s from '../sessions.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-22', title: 'Sessions (Schedule & History)', path: 'sessions', section: 'Sessions', header: 'root', tabBar: true, tab: 'sessions', states: ['default', 'loading', 'empty', 'error'] };

export default function P22Sessions() {
  const b = useChild();
  const [viewMode, setViewMode] = useState('week'); // week | month | year | custom
  const [weekOffset, setWeekOffset] = useState(0);
  const [day, setDay] = useState(0);
  const [selMonth, setSelMonth] = useState(() => b.todayIso.slice(0, 7));
  const [selYear, setSelYear] = useState(() => Number(b.todayIso.slice(0, 4)));
  const [fromDate, setFromDate] = useState(() => `${b.todayIso.slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(() => b.todayIso);

  const q = useMockQuery(() => b, [b.child.id, b.timetable.length, b.summary.hoursDone]);

  const weekDays = useMemo(() => {
    const base = new Date(`${b.todayIso}T00:00:00`);
    const offset = (base.getDay() + 6) % 7;
    const mon = new Date(base);
    mon.setDate(base.getDate() - offset + weekOffset * 7);
    return Array.from({ length: 6 }, (_, i) => {
      const dt = new Date(mon);
      dt.setDate(mon.getDate() + i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      return {
        day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
        num: String(dt.getDate()).padStart(2, '0'),
        iso,
      };
    });
  }, [b.todayIso, weekOffset]);

  const flatSessions = useMemo(() => {
    return b.timetable.flatMap((d) => (d.sessions || []).map((x) => ({ ...x, day: d.day })));
  }, [b.timetable]);

  const shiftMonth = (delta) => {
    const [y, m] = selMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const filteredList = useMemo(() => {
    if (viewMode === 'month') {
      return flatSessions.filter((x) => !x.date || x.date.startsWith(selMonth));
    }
    if (viewMode === 'year') {
      return flatSessions.filter((x) => !x.date || x.date.startsWith(String(selYear)));
    }
    if (viewMode === 'custom') {
      return flatSessions.filter((x) => {
        if (!x.date) return true;
        if (fromDate && x.date < fromDate) return false;
        if (toDate && x.date > toDate) return false;
        return true;
      });
    }
    return [];
  }, [viewMode, flatSessions, selMonth, selYear, fromDate, toDate]);

  return (
    <MobileScreen sunken>
      <StateView q={q} empty="No sessions scheduled" emptyText="The centre will share your child's timetable after admission.">{(d) => (
        <>
          <div className={c.chips}>
            {[
              { id: 'week', label: 'Week' },
              { id: 'month', label: 'Month' },
              { id: 'year', label: 'Year' },
              { id: 'custom', label: 'Custom' },
            ].map((m) => (
              <Chip key={m.id} active={viewMode === m.id} onClick={() => setViewMode(m.id)}>{m.label}</Chip>
            ))}
          </div>

          {viewMode === 'week' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px' }}>
                <button type="button" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
                <b style={{ fontSize: 13 }}>{formatDate(weekDays[0].iso)} – {formatDate(weekDays[5].iso)}</b>
                <button type="button" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
              </div>
              <div className={s.days}>
                {weekDays.map((wd, i) => (
                  <button key={wd.iso} className={[s.day, day === i ? s.dayOn : ''].join(' ')} onClick={() => setDay(i)}>
                    <small>{wd.day}</small><b>{wd.num}</b>
                  </button>
                ))}
              </div>
              {(() => {
                const target = weekDays[day];
                const daySessions = (d.timetable[day]?.sessions || []).filter((x) => !x.date || x.date === target.iso);
                return daySessions.length ? daySessions.map((x, idx) => (
                  <div key={`${x.start}-${x.therapy}-${idx}`} className={s.slot}>
                    <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
                    <div className={s.info}><img src={getAvatarUrl(x.therapistObj?.avatar || x.therapist, x.therapistObj?.name, 'teacher')} alt="" /><div><b>{x.therapyName}</b><span>{x.therapistObj.name} · {x.room}</span></div></div>
                  </div>
                )) : <ListRow icon={IconCalendarOff} title={`No sessions on ${formatDate(target.iso)}`} subtitle="Booked sessions for this date appear here." />;
              })()}
            </>
          )}

          {viewMode === 'month' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px' }}>
                <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
                <b style={{ fontSize: 14 }}>{monthLabel(selMonth)}</b>
                <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
              </div>
              <SectionTitle>{filteredList.length} sessions in {monthLabel(selMonth)}</SectionTitle>
              {filteredList.length ? filteredList.map((x, idx) => (
                <div key={`${x.start}-${idx}`} className={s.slot}>
                  <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
                  <div className={s.info}><img src={getAvatarUrl(x.therapistObj?.avatar || x.therapist, x.therapistObj?.name, 'teacher')} alt="" /><div><b>{x.therapyName}</b><span>{x.date ? formatDate(x.date) : x.day} · {x.therapistObj.name} · {x.room}</span></div></div>
                </div>
              )) : <ListRow icon={IconCalendarOff} title={`No sessions in ${monthLabel(selMonth)}`} subtitle="Switch month or check Week view." />}
            </>
          )}

          {viewMode === 'year' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px' }}>
                <button type="button" onClick={() => setSelYear((y) => y - 1)} aria-label="Previous year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
                <b style={{ fontSize: 14 }}>Year {selYear}</b>
                <button type="button" onClick={() => setSelYear((y) => y + 1)} aria-label="Next year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
              </div>
              <SectionTitle>{filteredList.length} sessions in {selYear}</SectionTitle>
              {filteredList.length ? filteredList.map((x, idx) => (
                <div key={`${x.start}-${idx}`} className={s.slot}>
                  <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
                  <div className={s.info}><img src={getAvatarUrl(x.therapistObj?.avatar || x.therapist, x.therapistObj?.name, 'teacher')} alt="" /><div><b>{x.therapyName}</b><span>{x.date ? formatDate(x.date) : x.day} · {x.therapistObj.name} · {x.room}</span></div></div>
                </div>
              )) : <ListRow icon={IconCalendarOff} title={`No sessions in ${selYear}`} subtitle="Booked sessions for this year appear here." />}
            </>
          )}

          {viewMode === 'custom' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px 10px' }}>
                <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </div>
              <SectionTitle>{filteredList.length} sessions in range</SectionTitle>
              {filteredList.length ? filteredList.map((x, idx) => (
                <div key={`${x.start}-${idx}`} className={s.slot}>
                  <div className={s.time}><b>{x.start}</b><small>to {x.end}</small></div>
                  <div className={s.info}><img src={getAvatarUrl(x.therapistObj?.avatar || x.therapist, x.therapistObj?.name, 'teacher')} alt="" /><div><b>{x.therapyName}</b><span>{x.date ? formatDate(x.date) : x.day} · {x.therapistObj.name} · {x.room}</span></div></div>
                </div>
              )) : <ListRow icon={IconCalendarOff} title="No sessions in selected dates" subtitle="Adjust From / To dates above." />}
            </>
          )}
        </>
      )}</StateView>
    </MobileScreen>
  );
}
