import { useEffect, useMemo, useState } from 'react';
import { IconCalendarEvent, IconCalendarTime, IconClock, IconLogin, IconLogout, IconPhoneCall, IconUsers, IconArrowRight } from '@tabler/icons-react';
import { Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import useGo from '../../../hooks/useGo';
import s from '../../desk.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-00', title: 'Overview', path: 'overview', section: 'Overview', states: ['default'] };

export default function FD00Overview() {
  const go = useGo();
  const toast = useToast();
  const {
    enquiries,
    appointments,
    students,
    timetables,
    staffLoginLogs,
    checkInShift,
    checkOutShift,
    dateBounds,
  } = useProtoStore();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeLogin = useMemo(() => (staffLoginLogs || []).find((l) => l.status === 'Logged In') || null, [staffLoginLogs]);
  const todayIso = new Date(nowMs).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const todayLog = useMemo(() => (staffLoginLogs || []).find((l) => l.date === todayIso) || null, [staffLoginLogs, todayIso]);
  const todayLoginMs = useMemo(() => {
    if (!todayLog || !todayLog.loginMs) return 0;
    return Math.max(0, (todayLog.status === 'Logged In' ? nowMs : (todayLog.logoutMs || nowMs)) - todayLog.loginMs);
  }, [todayLog, nowMs]);
  const fmtHrs = (ms) => {
    const totalMin = Math.floor(Math.max(0, ms) / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  const inRange = (d) => {
    if (!dateBounds?.from && !dateBounds?.to) return true;
    if (!d) return false;
    if (dateBounds.from && d < dateBounds.from) return false;
    if (dateBounds.to && d > dateBounds.to) return false;
    return true;
  };

  const rangedEnquiries = useMemo(() => enquiries.filter((e) => inRange(e.date)), [enquiries, dateBounds]);
  const rangedAppts = useMemo(() => appointments.filter((a) => inRange(a.date)), [appointments, dateBounds]);
  const workingCount = useMemo(() => rangedEnquiries.filter((e) => (e.stage || 'Working') === 'Working').length, [rangedEnquiries]);
  const bookedAppts = useMemo(() => rangedAppts.filter((a) => a.status === 'Booked'), [rangedAppts]);
  const activeStudents = useMemo(() => students.filter((x) => x.status === 'Active'), [students]);
  const totalSessions = useMemo(
    () => activeStudents.reduce((sum, c) => sum + (timetables[c.id] || []).reduce((n, d) => n + (d.sessions?.length || 0), 0), 0),
    [activeStudents, timetables]
  );

  const rangeLabel = dateBounds?.label || 'This Month';

  const kpis = [
    { label: `Working Enquiries (${rangeLabel})`, val: workingCount, sub: `${rangedEnquiries.length} logged in period`, icon: IconPhoneCall, to: 'enquiries' },
    { label: `OPD / PTM (${rangeLabel})`, val: bookedAppts.length, sub: `${rangedAppts.length} scheduled in period`, icon: IconCalendarEvent, to: 'appointments' },
    { label: 'Active Students (Current)', val: activeStudents.length, sub: `${students.length} total admitted`, icon: IconUsers, to: 'students' },
    { label: 'Weekly Sessions (Mon–Sat)', val: totalSessions, sub: 'Active timetable slots', icon: IconCalendarTime, to: 'sessions' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className={s.kpiGrid} style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" className={s.kpiCard} onClick={() => go(k.to)}>
              <div className={s.kpiTop}>
                <span>{k.label}</span>
                <Icon size={18} />
              </div>
              <b className={s.kpiVal}>{k.val}</b>
              <small className={s.kpiSub}>{k.sub} <IconArrowRight size={13} /></small>
            </button>
          );
        })}

        <div className={s.kpiCard} onClick={() => go('logins')}>
          <div className={s.kpiTop}>
            <span>My Login Hours</span>
            <IconClock size={18} />
          </div>
          <b className={s.kpiVal}>{fmtHrs(todayLoginMs)}</b>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
            <small className={s.kpiSub} style={{ whiteSpace: 'nowrap' }}>
              {todayLog?.status === 'Logged Out'
                ? `${todayLog.loginAt} – ${todayLog.logoutAt}`
                : activeLogin
                  ? `In ${activeLogin.loginAt}`
                  : 'Not punched in'}
            </small>
            <span onClick={(ev) => ev.stopPropagation()}>
              {activeLogin ? (
                <Button size="sm" block={false} variant="danger" style={{ background: '#DC2626', color: '#FFFFFF', height: 28, padding: '0 10px', fontSize: 12 }} onClick={async () => { try { await checkOutShift(); toast('Punched out · shift completed for today'); } catch (err) { toast(err?.data?.error?.message || 'Unable to punch out'); } }}><IconLogout size={13} />Out</Button>
              ) : todayLog ? (
                <Badge>Done</Badge>
              ) : (
                <Button size="sm" block={false} style={{ height: 28, padding: '0 10px', fontSize: 12 }} onClick={async () => { try { await checkInShift(); toast('Punched in · shift started'); } catch (err) { toast(err?.data?.error?.message || 'Unable to punch in'); } }}><IconLogin size={13} />Punch in</Button>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className={p.half}>
        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Upcoming OPD & PTM (Manpreet Ma&apos;am)</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => go('appointments')}>Open calendar</Button>
          </div>
          {bookedAppts.length ? (
            <div className={p.files}>
              {bookedAppts.slice(0, 6).map((a) => (
                <div key={a.id} className={p.kv} style={{ cursor: 'pointer' }} onClick={() => go('appointments')}>
                  <span><Badge>{a.kind || 'OPD'}</Badge> {a.e.child} · {a.e.parent}</span>
                  <b>{formatDate(a.date)} · {a.time}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className={p.muted} style={{ margin: 0 }}>No OPD or PTM appointments booked yet.</p>
          )}
        </div>

        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Recent Enquiries</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => go('enquiries')}>View all</Button>
          </div>
          {enquiries.length ? (
            <div className={p.files}>
              {enquiries.slice(0, 6).map((e) => (
                <div key={e.id} className={p.kv} style={{ cursor: 'pointer' }} onClick={() => go(`enquiry/${e.id}`)}>
                  <span><b>{e.child}</b> · {e.parent}</span>
                  <Badge>{e.stage || 'Working'}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className={p.muted} style={{ margin: 0 }}>No enquiries logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
