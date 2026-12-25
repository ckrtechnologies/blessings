import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconAlertTriangle, IconCalendarEvent, IconCash, IconQrcode, IconReceipt, IconUsers } from '@tabler/icons-react';
import { Avatar, Badge, Button, StateView } from '@shared/ui';
import { formatDate, formatINR } from '@shared/utils/format';
import {
  useGetAppointmentsQuery,
  useGetCollectionsReportQuery,
  useGetDashboardQuery,
  useGetDuesQuery,
  useGetQrProofsQuery,
  useGetStudentsQuery,
  useGetTeachersQuery,
  useGetTimetableQuery,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-02', title: 'Dashboard', path: 'dashboard', section: 'Overview', states: ['default', 'loading', 'error'] };

const toRupees = (paise) => Math.round(Number(paise || 0) / 100);
const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '09:00').slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const GRID_HOURS = [
  { label: '9–10 AM', start: 9 * 60, end: 10 * 60 },
  { label: '10–11 AM', start: 10 * 60, end: 11 * 60 },
  { label: '11–12 PM', start: 11 * 60, end: 12 * 60 },
  { label: '12–1 PM', start: 12 * 60, end: 13 * 60 },
  { label: '1–2 PM', start: 13 * 60, end: 14 * 60 },
  { label: '2–3 PM', start: 14 * 60, end: 15 * 60 },
  { label: '3–4 PM', start: 15 * 60, end: 16 * 60 },
  { label: '4–5 PM', start: 16 * 60, end: 17 * 60 },
  { label: '5–6 PM', start: 17 * 60, end: 18 * 60 },
];

function CompactMetric({ icon: Icon, label, value, sub, bg, fg, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-bg-surface)',
        cursor: 'pointer',
        textAlign: 'left',
        minWidth: 0,
      }}
    >
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: 9,
          background: bg,
          color: fg,
          display: 'grid',
          placeItems: 'center',
          flex: 'none',
        }}
      >
        <Icon size={18} stroke={1.9} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'nowrap' }}>
          <b style={{ fontSize: 17, fontWeight: 800, color: 'var(--color-text-primary)', whiteSpace: 'nowrap' }}>{value}</b>
          {sub && <small style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</small>}
        </div>
      </div>
    </button>
  );
}

function DonutChart({ segments, centerLabel, centerValue }) {
  const total = segments.reduce((sum, x) => sum + x.value, 0);
  const r = 46;
  const c = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', padding: '6px 0' }}>
      <svg width="118" height="118" viewBox="0 0 124 124" style={{ flexShrink: 0 }}>
        <circle cx="62" cy="62" r={r} fill="none" stroke="#e2e8f0" strokeWidth="16" />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.value <= 0) return null;
            const len = (seg.value / total) * c;
            const dashArray = `${len} ${c - len}`;
            const dashOffset = -acc;
            acc += len;
            return (
              <circle
                key={seg.label}
                cx="62"
                cy="62"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 62 62)"
              />
            );
          })}
        <text x="62" y="57" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">
          {centerLabel}
        </text>
        <text x="62" y="73" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">
          {centerValue}
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 }}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <i style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, display: 'inline-block' }} />
                <span>{seg.label}</span>
              </span>
              <b>
                {formatINR(seg.value)} <span className={s.muted}>({pct}%)</span>
              </b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LiveClockBadge() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <Badge tone="brand">
      Real-time · {new Date(nowMs).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
    </Badge>
  );
}

export default function A02Dashboard() {
  const go = useGo();
  const { from, to } = useSelector((st) => st.filters);
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const nowHm = new Date(nowMs).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
  const [nowH, nowM] = nowHm.split(':').map(Number);
  const nowIstMins = (nowH || 0) * 60 + (nowM || 0);

  const todayJsDay = new Date(`${todayIst}T12:00:00Z`).getUTCDay();
  const isSunday = todayJsDay === 0;

  const dashQ = useGetDashboardQuery();
  const colQ = useGetCollectionsReportQuery(from && to ? { from, to } : {});
  const qrQ = useGetQrProofsQuery({ status: 'pending' });
  const duesQ = useGetDuesQuery();
  const apptQ = useGetAppointmentsQuery({ from: todayIst, to: todayIst });
  const ttQ = useGetTimetableQuery({ on: todayIst, weekday: todayJsDay }, { skip: isSunday });
  const thQ = useGetTeachersQuery();
  const stQ = useGetStudentsQuery();

  const dash = dashQ.data || {};
  const col = colQ.data || {};
  const bySource = col.bySource || dash.collections?.bySource || { cash: 0, upi_qr: 0, gateway: 0 };
  const periodTotalPaise = col.totalPaise ?? dash.collections?.monthPaise ?? 0;

  const qrList = Array.isArray(qrQ.data) ? qrQ.data : qrQ.data?.items || [];
  const duesList = Array.isArray(duesQ.data) ? duesQ.data : duesQ.data?.items || [];
  const apptsList = Array.isArray(apptQ.data) ? apptQ.data : apptQ.data?.items || [];
  const teachers = (Array.isArray(thQ.data) ? thQ.data : thQ.data?.items || []).filter((t) => t.status === 'active');
  const students = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
  const todaySlots = isSunday ? [] : Array.isArray(ttQ.data) ? ttQ.data : ttQ.data?.items || [];

  const studentAvatarMap = useMemo(() => new Map(students.map((st) => [st.id, st.avatarUrl || st.id])), [students]);

  const sessionsByTeacher = useMemo(() => {
    const map = new Map();
    for (const sl of todaySlots) {
      if (sl.status === 'cancelled') continue;
      if (!map.has(sl.therapistId)) map.set(sl.therapistId, []);
      map.get(sl.therapistId).push({
        ...sl,
        startMin: toMin(sl.startAt),
        endMin: Math.max(toMin(sl.startAt) + 15, toMin(sl.endAt)),
      });
    }
    return map;
  }, [todaySlots]);

  const segments = [
    { label: 'Cash', value: toRupees(bySource.cash), color: 'var(--color-action-primary)' },
    { label: 'UPI QR', value: toRupees(bySource.upi_qr), color: 'var(--color-accent)' },
    { label: 'Online', value: toRupees(bySource.gateway), color: 'var(--color-info)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: '1 1 0%', minHeight: 0, overflow: 'hidden' }}>
      <StateView q={dashQ} rows={4}>
        {() => (
          <>
            <div className={s.kpis} style={{ flex: 'none', marginBottom: 0, gap: 10 }}>
              <CompactMetric
                icon={IconCash}
                label="Collected (Period)"
                value={formatINR(toRupees(periodTotalPaise))}
                sub={`Today ${formatINR(toRupees(dash.collections?.todayPaise))}`}
                bg="var(--color-action-primary-soft)"
                fg="var(--color-text-brand)"
                onClick={() => go('collections')}
              />
              <CompactMetric
                icon={IconAlertTriangle}
                label="Total Dues"
                value={formatINR(toRupees(dash.dues?.totalDuePaise))}
                sub={`${duesList.length} open`}
                bg="var(--color-warning-bg)"
                fg="var(--color-warning)"
                onClick={() => go('dues')}
              />
              <CompactMetric
                icon={IconQrcode}
                label="Pending QR Proofs"
                value={String(dash.pendingQr?.count ?? qrList.length)}
                sub={`${formatINR(toRupees(dash.pendingQr?.sumPaise))} to verify`}
                bg="var(--color-accent-50)"
                fg="var(--color-text-accent)"
                onClick={() => go('qr-verify')}
              />
              <CompactMetric
                icon={IconUsers}
                label="Active Students"
                value={String(dash.activeStudents ?? 0)}
                sub={`${todaySlots.length} classes today`}
                bg="var(--color-info-bg)"
                fg="var(--color-info)"
                onClick={() => go('students')}
              />
            </div>

            {/* Live Class Tracking Grid (Teachers × Hours for Today) */}
            <div className={s.panel} style={{ padding: 12, flex: '1 1 0%', minHeight: 200, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div className={s.pTitle} style={{ flex: 'none', marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span>Live Class Tracking · {formatDate(todayIst)}</span>
                  <LiveClockBadge />
                </span>
                <Button size="xs" block={false} variant="outline" onClick={() => go('timetable')}>
                  Full Session Calendar
                </Button>
              </div>
              <div style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', overscrollBehavior: 'contain', border: '1px solid var(--color-border)', borderRadius: 8 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#064e3b', color: '#ffffff' }}>
                      <th style={{ position: 'sticky', top: 0, left: 0, zIndex: 4, background: '#064e3b', textAlign: 'left', padding: '7px 10px', whiteSpace: 'nowrap', borderRight: '1px solid rgba(255,255,255,0.2)', minWidth: 160 }}>
                        Teacher
                      </th>
                      {GRID_HOURS.map((h) => {
                        const isNow = nowIstMins >= h.start && nowIstMins < h.end;
                        return (
                          <th
                            key={h.label}
                            style={{
                              position: 'sticky',
                              top: 0,
                              zIndex: 3,
                              textAlign: 'center',
                              padding: '7px 6px',
                              whiteSpace: 'nowrap',
                              borderRight: '1px solid rgba(255,255,255,0.18)',
                              background: isNow ? '#0f766e' : '#064e3b',
                              minWidth: 118,
                            }}
                          >
                            {h.label}
                            {isNow ? ' · NOW' : ''}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.length === 0 ? (
                      <tr>
                        <td colSpan={GRID_HOURS.length + 1} style={{ padding: 14, textAlign: 'center', color: 'var(--color-text-muted)' }}>
                          No active teachers found.
                        </td>
                      </tr>
                    ) : (
                      teachers.map((th) => {
                        const list = sessionsByTeacher.get(th.id) || [];
                        return (
                          <tr key={th.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                            <td
                              style={{ position: 'sticky', left: 0, zIndex: 2, padding: '6px 10px', borderRight: '1px solid var(--color-border)', cursor: 'pointer', background: '#f8fafc', whiteSpace: 'nowrap' }}
                              onClick={() => go(`staff-360/${th.id}`)}
                            >
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <Avatar id={th.avatarUrl || th.id} name={th.name} role="teacher" size="xs" />
                                <b>{th.name}</b>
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
                                          key={`${x.id}-${idx}`}
                                          type="button"
                                          onClick={() => go(`student/${x.studentId}`)}
                                          style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            padding: '3px 6px',
                                            borderRadius: 6,
                                            border: '1px solid #a7f3d0',
                                            background: isNow ? '#d1fae5' : '#ecfdf5',
                                            color: '#064e3b',
                                            cursor: 'pointer',
                                            textAlign: 'left',
                                            fontSize: 11,
                                            width: '100%',
                                          }}
                                        >
                                          <Avatar id={studentAvatarMap.get(x.studentId) || x.studentId} name={x.studentName || ''} size="xs" />
                                          <span style={{ minWidth: 0, overflow: 'clip', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            <b>{x.studentName || 'Student'}</b>
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ display: 'block', textAlign: 'center', color: '#cbd5e1', fontSize: 11 }}>—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={s.half} style={{ flex: 'none', marginBottom: 0 }}>
              <div className={s.panel} style={{ padding: 12 }}>
                <h3 className={s.pTitle} style={{ marginBottom: 8 }}>
                  <span>Collections by Mode</span>
                  <Button size="xs" block={false} variant="outline" onClick={() => go('collections')}>
                    Full report
                  </Button>
                </h3>
                <DonutChart
                  segments={segments}
                  centerLabel="TOTAL"
                  centerValue={formatINR(toRupees(periodTotalPaise))}
                />
              </div>

              <div className={s.panel} style={{ padding: 12 }}>
                <h3 className={s.pTitle} style={{ marginBottom: 8 }}>
                  <span>Money To-Dos &amp; Quick Actions</span>
                  <Button size="xs" block={false} onClick={() => go('record-payment')}>
                    Record payment
                  </Button>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className={s.kv}>
                    <span>Pending UPI-QR Proofs</span>
                    <Button size="xs" block={false} variant="outline" onClick={() => go('qr-verify')}>
                      Verify ({qrList.length})
                    </Button>
                  </div>
                  <div className={s.kv}>
                    <span>Open Fee Dues</span>
                    <Button size="xs" block={false} variant="outline" onClick={() => go('dues')}>
                      Review ({duesList.length})
                    </Button>
                  </div>
                  <div className={s.kv}>
                    <span>Receipts Register</span>
                    <Button size="xs" block={false} variant="outline" onClick={() => go('receipts')}>
                      <IconReceipt size={14} />View all
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className={s.panel} style={{ flex: 'none', padding: 12 }}>
              <h3 className={s.pTitle} style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <IconCalendarEvent size={18} />
                  Today&apos;s OPD &amp; PTM ({formatDate(todayIst)})
                </span>
                <Button size="xs" block={false} variant="outline" onClick={() => go('appointments')}>
                  Open calendar
                </Button>
              </h3>
              {apptsList.length === 0 ? (
                <p className={s.muted} style={{ margin: 0 }}>
                  No OPD or PTM appointments scheduled for today.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {apptsList.slice(0, 5).map((a) => (
                    <div key={a.id} className={s.kv}>
                      <span>
                        <b>{a.childName || a.studentName || 'Appointment'}</b> · {String(a.kind || 'opd').toUpperCase()}
                      </span>
                      <Badge tone={a.status === 'confirmed' ? 'success' : 'brand'}>{a.status || 'scheduled'}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </StateView>
    </div>
  );
}
