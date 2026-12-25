import { useEffect, useMemo, useState } from 'react';
import { IconCalendarEvent, IconCalendarTime, IconClock, IconLogin, IconLogout, IconPhoneCall, IconUsers, IconArrowRight } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { WEEKDAYS, toMin } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '../../desk.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-00', title: 'Overview', path: 'overview', section: 'Overview', states: ['default'] };

const GRID_HOURS = [
  { label: '9:00 am', start: 9 * 60, end: 10 * 60 },
  { label: '10:00 am', start: 10 * 60, end: 11 * 60 },
  { label: '11:00 am', start: 11 * 60, end: 12 * 60 },
  { label: '12:00 pm', start: 12 * 60, end: 13 * 60 },
  { label: '1:00 pm', start: 13 * 60, end: 14 * 60 },
  { label: '2:00 pm', start: 14 * 60, end: 15 * 60 },
  { label: '3:00 pm', start: 15 * 60, end: 16 * 60 },
  { label: '4:00 pm', start: 16 * 60, end: 17 * 60 },
  { label: '5:00 pm', start: 17 * 60, end: 18 * 60 },
];

export default function FD00Overview() {
  const go = useGo();
  const toast = useToast();
  const {
    enquiries,
    appointments,
    students,
    therapists,
    specialities,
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
  const todayDow = useMemo(() => {
    const d = new Date(`${todayIso}T12:00:00Z`).getUTCDay();
    return d === 0 ? 'Mon' : WEEKDAYS[d - 1];
  }, [todayIso]);
  const nowIstMins = useMemo(() => {
    const parts = new Date(nowMs).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' }).split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }, [nowMs]);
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
  const upcomingAppts = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'Booked' && (!a.date || a.date >= todayIso))
        .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || '')),
    [appointments, todayIso]
  );
  const activeStudents = useMemo(() => students.filter((x) => x.status === 'Active'), [students]);
  const activeTeachers = useMemo(() => therapists.filter((t) => (t.status || 'Active') === 'Active'), [therapists]);
  const therapyName = (id) => specialities.find((sp) => sp.id === id || sp.name === id)?.name || id || '';

  const todaySessionsByTeacher = useMemo(() => {
    const map = new Map();
    for (const st of activeStudents) {
      for (const dd of timetables[st.id] || []) {
        if (dd.day !== todayDow) continue;
        for (const sess of dd.sessions || []) {
          if (sess.validFrom && sess.validFrom > todayIso) continue;
          if (sess.validTo && sess.validTo < todayIso) continue;
          if (sess.date && sess.date !== todayIso) continue;
          const thId = sess.therapist;
          if (!map.has(thId)) map.set(thId, []);
          map.get(thId).push({
            ...sess,
            st,
            startMin: toMin(sess.start),
            endMin: toMin(sess.end),
          });
        }
      }
    }
    return map;
  }, [activeStudents, timetables, todayDow, todayIso]);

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

      {/* Real-Time Timetable Grid (Teachers × Hours for Today) */}
      <div className={s.panelCard}>
        <div className={s.panelHead}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <b>Live Timetable Grid · {todayDow}, {formatDate(todayIso)}</b>
            <Badge tone="brand">Real-time · {new Date(nowMs).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true })}</Badge>
          </span>
          <Button size="sm" block={false} variant="outline" onClick={() => go('sessions')}>Full Session Calendar</Button>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid var(--color-border)', borderRadius: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#064e3b', color: '#ffffff' }}>
                <th style={{ textAlign: 'left', padding: '8px 12px', whiteSpace: 'nowrap', borderRight: '1px solid rgba(255,255,255,0.2)', minWidth: 170 }}>Teacher</th>
                {GRID_HOURS.map((h) => {
                  const isNow = nowIstMins >= h.start && nowIstMins < h.end;
                  return (
                    <th key={h.label} style={{ textAlign: 'center', padding: '8px 6px', whiteSpace: 'nowrap', borderRight: '1px solid rgba(255,255,255,0.18)', background: isNow ? '#0f766e' : undefined, minWidth: 120 }}>
                      {h.label}{isNow ? ' · NOW' : ''}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {activeTeachers.map((th) => {
                const list = todaySessionsByTeacher.get(th.id) || [];
                return (
                  <tr key={th.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td
                      style={{ padding: '6px 10px', borderRight: '1px solid var(--color-border)', cursor: 'pointer', background: '#f8fafc', whiteSpace: 'nowrap' }}
                      onClick={() => go(`teacher/${th.id}`)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Avatar id={th.avatar || th.id} name={th.name} role="teacher" size="xs" />
                        <span><b>{th.name}</b></span>
                      </span>
                    </td>
                    {GRID_HOURS.map((h) => {
                      const isNow = nowIstMins >= h.start && nowIstMins < h.end;
                      const hits = list.filter((x) => x.startMin < h.end && x.endMin > h.start);
                      return (
                        <td
                          key={h.label}
                          style={{
                            padding: 4,
                            borderRight: '1px solid var(--color-border)',
                            background: isNow ? '#f0fdf4' : undefined,
                            verticalAlign: 'middle',
                          }}
                        >
                          {hits.length ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              {hits.map((x, idx) => (
                                <button
                                  key={`${x.id || x.st.id}-${idx}`}
                                  type="button"
                                  onClick={() => go(`student/${x.st.id}`)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '4px 6px',
                                    borderRadius: 6,
                                    border: '1px solid #a7f3d0',
                                    background: isNow ? '#bbf7d0' : '#ecfdf5',
                                    color: '#064e3b',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    width: '100%',
                                  }}
                                >
                                  <Avatar id={x.st.avatar || x.st.id} name={x.st.name} size="xs" />
                                  <span style={{ minWidth: 0, overflow: 'hidden' }}>
                                    <b style={{ display: 'block', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.st.name}</b>
                                    <small style={{ display: 'block', fontSize: 10, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{therapyName(x.therapy)}</small>
                                  </span>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span style={{ display: 'block', textAlign: 'center', color: '#94a3b8', fontSize: 11 }}>—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className={p.half}>
        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Upcoming OPD &amp; PTM (Next 5)</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => go('appointments')}>View more</Button>
          </div>
          {upcomingAppts.length ? (
            <div className={p.files}>
              {upcomingAppts.slice(0, 5).map((a) => (
                <div key={a.id} className={p.kv} style={{ cursor: 'pointer' }} onClick={() => go('appointments')}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={a.e?.id || a.id} name={a.e?.child || 'Child'} size="xs" />
                    <Badge>{a.kind || 'OPD'}</Badge>
                    <span><b>{a.e?.child}</b> · {a.e?.parent}</span>
                  </span>
                  <b>{formatDate(a.date)} · {a.time}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className={p.muted} style={{ margin: 0 }}>No upcoming OPD or PTM appointments booked.</p>
          )}
        </div>

        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Recent Enquiries (Latest 5)</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => go('enquiries')}>View more</Button>
          </div>
          {enquiries.length ? (
            <div className={p.files}>
              {enquiries.slice(0, 5).map((e) => (
                <div key={e.id} className={p.kv} style={{ cursor: 'pointer' }} onClick={() => go(`enquiry/${e.id}`)}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Avatar id={e.id} name={e.child} size="xs" />
                    <span><b>{e.child}</b> · {e.parent}</span>
                  </span>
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
