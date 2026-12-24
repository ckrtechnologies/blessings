import { useMemo, useState } from 'react';
import { IconCalendarCheck, IconCalendarX, IconCalendarOff, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Badge, Chip, Input, Segmented, StateView, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate, monthLabel } from '@shared/utils/format';
import useChild from '../../../hooks/useChild';
import s from '../attendance.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-12', title: 'Attendance & Monthly Hours', path: 'attendance', section: 'Sessions', header: 'stack', appTitle: 'Attendance & hours', back: 'sessions', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const icon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };
const tone = { Attended: 'success', Absent: 'error', Cancelled: undefined };
const dayName = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });

export default function P12Attendance() {
  const b = useChild();
  const [f, setF] = useState('All');
  const [period, setPeriod] = useState('month'); // month | year | custom
  const [selMonth, setSelMonth] = useState(() => b.todayIso.slice(0, 7));
  const [selYear, setSelYear] = useState(() => Number(b.todayIso.slice(0, 4)));
  const [fromDate, setFromDate] = useState(() => `${b.todayIso.slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(() => b.todayIso);

  const q = useMockQuery(() => b, [b.child.id, b.attendance.length]);

  const shiftMonth = (delta) => {
    const [y, m] = selMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const periodRows = useMemo(() => {
    return (b.attendance || []).filter((a) => {
      if (period === 'month') return (a.date || '').startsWith(selMonth);
      if (period === 'year') return (a.date || '').startsWith(String(selYear));
      if (period === 'custom') {
        if (fromDate && a.date < fromDate) return false;
        if (toDate && a.date > toDate) return false;
      }
      return true;
    });
  }, [b.attendance, period, selMonth, selYear, fromDate, toDate]);

  const attendedCount = periodRows.filter((a) => a.status === 'Attended').length;
  const absentCount = periodRows.filter((a) => a.status === 'Absent').length;
  const cancelledCount = periodRows.filter((a) => a.status === 'Cancelled').length;
  const hrsDone = Math.round(periodRows.filter((a) => a.status === 'Attended').reduce((n, a) => n + (Number(a.hours) || 0), 0) * 10) / 10;
  const hrsPlan = Math.max(hrsDone, periodRows.length * (Number(b.child.hours) || 1));

  return (
    <MobileScreen>
      <div className={c.chips}>
        {[
          { id: 'month', label: 'Month-wise' },
          { id: 'year', label: 'Year-wise' },
          { id: 'custom', label: 'Custom range' },
        ].map((p) => (
          <Chip key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</Chip>
        ))}
      </div>

      {period === 'month' && (
        <div className={s.month}>
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month"><IconChevronLeft size={20} /></button>
          <b>{monthLabel(selMonth)}</b>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month"><IconChevronRight size={20} /></button>
        </div>
      )}

      {period === 'year' && (
        <div className={s.month}>
          <button type="button" onClick={() => setSelYear((y) => y - 1)} aria-label="Previous year"><IconChevronLeft size={20} /></button>
          <b>Year {selYear}</b>
          <button type="button" onClick={() => setSelYear((y) => y + 1)} aria-label="Next year"><IconChevronRight size={20} /></button>
        </div>
      )}

      {period === 'custom' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px 12px' }}>
          <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      )}

      <StateView q={q} empty="No sessions marked yet" emptyText="Attendance appears here once the therapist marks a session.">{(d) => {
        const shown = periodRows.filter((a) => f === 'All' || a.status === f);
        return (
          <>
            <div className={c.hero}>
              <span className={c.heroLabel}>Hours attended vs plan</span>
              <span className={c.heroValue}>{hrsDone} / {hrsPlan} hrs</span>
              <span className={c.heroSub}>Plan {d.child.hours} hrs/day · {periodRows.length} sessions recorded</span>
            </div>
            <div className={s.stats}>
              <div className={s.stat}><b>{attendedCount}</b><span>Attended</span></div>
              <div className={s.stat}><b>{absentCount}</b><span>Absent</span></div>
              <div className={s.stat}><b>{cancelledCount}</b><span>Cancelled</span></div>
            </div>
            <div className={c.pad}><Segmented value={f} onChange={setF} options={['All', 'Attended', 'Absent', 'Cancelled'].map((x) => ({ value: x, label: x }))} /></div>
            {shown.length ? shown.map((a) => {
              const timeRef = a.scheduledStart && a.scheduledEnd
                ? `${a.scheduledStart} – ${a.scheduledEnd}`
                : (a.checkInAt ? `In ${a.checkInAt}${a.checkOutAt ? ` · Out ${a.checkOutAt}` : ''}` : 'Time not specified');
              return (
                <ListRow
                  key={a.id || a.date}
                  icon={icon[a.status] || IconCalendarCheck}
                  tone={tone[a.status]}
                  title={`${dayName(a.date)}, ${formatDate(a.date)} · ${a.therapy}`}
                  subtitle={`${timeRef} · ${a.therapistName} · ${a.room}`}
                  right={a.hours ? `${a.hours} hrs` : '—'}
                  meta={<Badge>{a.status}</Badge>}
                />
              );
            }) : <ListRow icon={IconCalendarOff} title="No attendance records in this period" subtitle="Try changing the filter or date range." />}
          </>
        );
      }}</StateView>
    </MobileScreen>
  );
}
