// FD-00 Overview — 1:1 prototype layout + 4 clickable KPI tiles + Shift Punch In/Out
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconArrowRight,
  IconCalendarEvent,
  IconCalendarTime,
  IconClock,
  IconLogin,
  IconLogout,
  IconPhoneCall,
  IconUsers,
} from '@tabler/icons-react';
import { Badge, Button } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import {
  useCheckInMutation,
  useCheckOutMutation,
  useGetAppointmentsQuery,
  useGetEnquiriesQuery,
  useGetMyShiftsQuery,
  useGetStudentsQuery,
  useGetTimetableQuery,
} from '../deskApi';
import s from '../desk.module.css';
import p from '@shared/web/page.module.css';

export default function FD00Overview() {
  const navigate = useNavigate();
  const toast = useToast();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data: shiftData } = useGetMyShiftsQuery();
  const { data: enquiries = [] } = useGetEnquiriesQuery();
  const { data: appointments = [] } = useGetAppointmentsQuery({});
  const { data: students = [] } = useGetStudentsQuery({});
  const { data: slots = [] } = useGetTimetableQuery({});
  const [checkIn, { isLoading: checkingIn }] = useCheckInMutation();
  const [checkOut, { isLoading: checkingOut }] = useCheckOutMutation();

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayShift = shiftData?.today || null;
  const activeLogin = Boolean(todayShift?.checkedInAt && !todayShift?.checkedOutAt);

  const todayLoginMs = useMemo(() => {
    if (!todayShift?.checkedInAt) return 0;
    const start = new Date(todayShift.checkedInAt).getTime();
    const end = todayShift.checkedOutAt ? new Date(todayShift.checkedOutAt).getTime() : nowMs;
    return Math.max(0, end - start);
  }, [todayShift, nowMs]);

  const fmtHrs = (ms) => {
    const totalMin = Math.floor(Math.max(0, ms) / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  };

  const workingCount = useMemo(
    () => enquiries.filter((e) => (e.stage || 'working') === 'working').length,
    [enquiries]
  );
  const bookedAppts = useMemo(
    () => appointments.filter((a) => (a.status || 'booked') === 'booked'),
    [appointments]
  );
  const activeStudents = useMemo(
    () => students.filter((x) => (x.status || 'active') === 'active'),
    [students]
  );

  const kpis = [
    {
      label: 'Working Enquiries',
      val: workingCount,
      sub: `${enquiries.length} total logged`,
      icon: IconPhoneCall,
      to: '/enquiries',
    },
    {
      label: "Manpreet Ma'am OPD / PTM",
      val: bookedAppts.length,
      sub: `${appointments.length} total scheduled`,
      icon: IconCalendarEvent,
      to: '/appointments',
    },
    {
      label: 'Active Students',
      val: activeStudents.length,
      sub: `${students.length} admitted`,
      icon: IconUsers,
      to: '/students',
    },
    {
      label: 'Weekly Sessions',
      val: slots.length,
      sub: 'Across Mon–Sat timetable',
      icon: IconCalendarTime,
      to: '/sessions',
    },
  ];

  const handlePunchIn = async () => {
    try {
      await checkIn().unwrap();
      toast('Punched in · shift started');
    } catch (err) {
      toast(err?.data?.error?.message || 'Could not punch in');
    }
  };

  const handlePunchOut = async () => {
    try {
      await checkOut().unwrap();
      toast('Punched out · shift completed for today');
    } catch (err) {
      toast(err?.data?.error?.message || 'Could not punch out');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Strictly 4 KPI tiles per CKR-SKILL-WEB-V1 */}
      <div className={s.kpiGrid}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button key={k.label} type="button" className={s.kpiCard} onClick={() => navigate(k.to)}>
              <div className={s.kpiTop}>
                <span>{k.label}</span>
                <Icon size={18} />
              </div>
              <b className={s.kpiVal}>{k.val}</b>
              <small className={s.kpiSub}>
                {k.sub} <IconArrowRight size={13} />
              </small>
            </button>
          );
        })}
      </div>

      {/* Shift Punch In/Out bar */}
      <div className={s.panelCard}>
        <div className={s.panelHead}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <IconClock size={18} />
            <b>My Shift Today · {fmtHrs(todayLoginMs)}</b>
            <span className={p.muted}>
              {todayShift?.checkedOutAt
                ? `${new Date(todayShift.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} – ${new Date(todayShift.checkedOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                : activeLogin
                  ? `Punched in at ${new Date(todayShift.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                  : 'Not punched in yet'}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {activeLogin ? (
              <Button
                size="sm"
                block={false}
                variant="danger"
                loading={checkingOut}
                disabled={checkingOut}
                onClick={handlePunchOut}
              >
                <IconLogout size={14} /> Punch out
              </Button>
            ) : todayShift?.checkedOutAt ? (
              <Badge tone="green">Shift completed</Badge>
            ) : (
              <Button
                size="sm"
                block={false}
                loading={checkingIn}
                disabled={checkingIn}
                onClick={handlePunchIn}
              >
                <IconLogin size={14} /> Punch in
              </Button>
            )}
            <Button size="sm" block={false} variant="ghost" onClick={() => navigate('/shifts')}>
              Shift log
            </Button>
          </span>
        </div>
      </div>

      <div className={p.half}>
        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Upcoming OPD &amp; PTM (Manpreet Ma&apos;am)</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => navigate('/appointments')}>
              Open calendar
            </Button>
          </div>
          {bookedAppts.length ? (
            <div className={p.files}>
              {bookedAppts.slice(0, 6).map((a) => (
                <div
                  key={a.id}
                  className={p.kv}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate('/appointments')}
                >
                  <span>
                    <Badge>{(a.kind || 'OPD').toUpperCase()}</Badge> {a.childName || a.studentName || '—'} ·{' '}
                    {a.parentName || a.parentPhone || ''}
                  </span>
                  <b>
                    {formatDate(a.scheduledOn)} · {a.slotTime}
                  </b>
                </div>
              ))}
            </div>
          ) : (
            <p className={p.muted} style={{ margin: 0 }}>
              No OPD or PTM appointments booked yet.
            </p>
          )}
        </div>

        <div className={s.panelCard}>
          <div className={s.panelHead}>
            <b>Recent Enquiries</b>
            <Button size="sm" block={false} variant="ghost" onClick={() => navigate('/enquiries')}>
              View all
            </Button>
          </div>
          {enquiries.length ? (
            <div className={p.files}>
              {enquiries.slice(0, 6).map((e) => (
                <div
                  key={e.id}
                  className={p.kv}
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/enquiries/${e.id}`)}
                >
                  <span>
                    <b>{e.childName}</b> · {e.parentName}
                  </span>
                  <Badge>{e.stage || 'working'}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className={p.muted} style={{ margin: 0 }}>
              No enquiries logged yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
