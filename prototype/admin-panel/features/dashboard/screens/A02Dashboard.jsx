import { useMemo, useState } from 'react';
import { IconAlertTriangle, IconCalendarEvent, IconCash, IconDownload, IconUsers } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, StatCard, StateView } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatINR, formatDate, monthLabel } from '@shared/utils/format';
import { exportExcel } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-02', title: 'Owner Dashboard', path: 'dashboard', section: 'Overview', states: ['default', 'loading', 'error'] };

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function getRangeBounds(preset, customFrom, customTo) {
  const now = new Date();
  const today = toIso(now);
  if (preset === 'Today') return { from: today, to: today };
  if (preset === 'This Week') {
    const wd = now.getDay();
    const mon = new Date(now);
    mon.setDate(now.getDate() + (wd === 0 ? -6 : 1 - wd));
    const sat = new Date(mon);
    sat.setDate(mon.getDate() + 5);
    return { from: toIso(mon), to: toIso(sat) };
  }
  if (preset === 'This Month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { from: toIso(first), to: toIso(last) };
  }
  if (preset === 'Custom') return { from: customFrom || '', to: customTo || '' };
  return { from: '', to: '' };
}

function DonutChart({ segments, centerLabel, centerValue }) {
  const total = segments.reduce((sum, x) => sum + x.value, 0);
  const r = 46;
  const c = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', padding: '6px 0' }}>
      <svg width="124" height="124" viewBox="0 0 124 124" style={{ flexShrink: 0 }}>
        <circle cx="62" cy="62" r={r} fill="none" stroke="#e2e8f0" strokeWidth="16" />
        {total > 0 && segments.map((seg) => {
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
        <text x="62" y="57" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">{centerLabel}</text>
        <text x="62" y="73" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">{centerValue}</text>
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
              <b>{formatINR(seg.value)} <span className={s.muted}>({pct}%)</span></b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HorizontalBars({ items, emptyText }) {
  if (!items.length) return <p className={s.muted}>{emptyText}</p>;
  const max = Math.max(1, ...items.map((x) => x.value));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4 }}>
      {items.map((item) => (
        <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {item.avatar}
              <b>{item.label}</b>
              {item.sub && <span className={s.muted}>{item.sub}</span>}
            </span>
            <b>{item.display}</b>
          </div>
          <div style={{ height: 8, borderRadius: 99, background: '#f1f5f9', overflow: 'hidden' }}>
            <div style={{ width: `${Math.max(item.value > 0 ? 6 : 0, Math.round((item.value / max) * 100))}%`, height: '100%', borderRadius: 99, background: item.color || '#064e3b', transition: 'width 0.3s ease' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function A02Dashboard() {
  const go = useGo();
  const toast = useToast();
  const {
    students,
    enquiries,
    appointments,
    timetables,
    fees,
    qrProofs,
    receipts,
    therapists,
    attendanceLogs,
    staffLoginLogs,
    leaveRequests,
  } = useProtoStore();
  const q = useMockQuery(() => true);

  const [preset, setPreset] = useState('This Month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const { from, to } = useMemo(() => getRangeBounds(preset, customFrom, customTo), [preset, customFrom, customTo]);
  const inRange = (dStr) => {
    if (!from && !to) return true;
    if (!dStr) return false;
    if (from && dStr < from) return false;
    if (to && dStr > to) return false;
    return true;
  };

  const todayIso = toIso(new Date());

  // 1. Students & Filtered Enquiries Funnel
  const activeStudents = useMemo(() => students.filter((x) => x.status === 'Active'), [students]);
  const rangeEnquiries = useMemo(() => enquiries.filter((e) => inRange(e.date)), [enquiries, from, to]);
  const workingEnq = useMemo(() => rangeEnquiries.filter((e) => (e.stage || 'Working') === 'Working'), [rangeEnquiries]);
  const wonEnq = useMemo(() => rangeEnquiries.filter((e) => (e.stage || (e.status === 'Converted' ? 'Won' : '')) === 'Won'), [rangeEnquiries]);
  const lostEnq = useMemo(() => rangeEnquiries.filter((e) => (e.stage || (e.status === 'Not interested' ? 'Lost' : '')) === 'Lost'), [rangeEnquiries]);
  const conversionPct = rangeEnquiries.length ? Math.round((wonEnq.length / rangeEnquiries.length) * 100) : 0;

  // 2. Filtered OPD & PTM Appointments
  const bookedAppts = useMemo(() => appointments.filter((a) => a.status === 'Booked' && inRange(a.date)), [appointments, from, to]);

  // 3. Financials & Filtered Collections
  const pendingDuesList = useMemo(() => {
    return fees
      .map((f) => {
        const st = students.find((x) => x.id === f.studentId) || { id: f.studentId, name: 'Student', adm: '—' };
        const net = Math.max(0, f.amount - (f.discount || 0));
        const balance = Math.max(0, net - (f.paid || 0));
        return { ...f, st, net, balance };
      })
      .filter((x) => x.balance > 0);
  }, [fees, students]);

  const rangeReceipts = useMemo(() => receipts.filter((r) => inRange(r.date)), [receipts, from, to]);
  const rangeBilled = useMemo(() => fees.filter((f) => inRange(`${f.month}-01`) || inRange(f.dueDate)).reduce((sum, f) => sum + Math.max(0, f.amount - (f.discount || 0)), 0), [fees, from, to]);
  const rangeCollected = useMemo(() => rangeReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0), [rangeReceipts]);
  const collectedToday = useMemo(() => receipts.filter((r) => r.date === todayIso).reduce((sum, r) => sum + (Number(r.amount) || 0), 0), [receipts, todayIso]);
  const collectionRate = rangeBilled > 0 ? Math.min(100, Math.round((rangeCollected / rangeBilled) * 100)) : 0;
  const pendingDuesTotal = pendingDuesList.reduce((sum, x) => sum + x.balance, 0);

  const modeSplit = useMemo(() => {
    const out = { online: 0, qr: 0, offline: 0 };
    rangeReceipts.forEach((r) => {
      const amt = Number(r.amount) || 0;
      if (r.mode === 'Online Gateway') out.online += amt;
      else if (r.mode === 'UPI QR') out.qr += amt;
      else out.offline += amt;
    });
    return out;
  }, [rangeReceipts]);

  // Rolling 6-month trend bar chart
  const monthlyBars = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ key, label: monthLabel(key).slice(0, 3), online: 0, offline: 0 });
    }
    receipts.forEach((r) => {
      const k = (r.date || '').slice(0, 7);
      const hit = months.find((m) => m.key === k);
      if (!hit) return;
      const amt = Number(r.amount) || 0;
      if (r.mode === 'Online Gateway') hit.online += amt;
      else hit.offline += amt;
    });
    return months;
  }, [receipts]);
  const maxBar = Math.max(1, ...monthlyBars.map((m) => m.online + m.offline));

  // 4. Filtered Sessions & Attendance
  const flatSessions = useMemo(() => {
    const out = [];
    activeStudents.forEach((c) => {
      (timetables[c.id] || []).forEach((dd) => {
        (dd.sessions || []).forEach((sess) => {
          if (inRange(sess.date)) out.push({ ...sess, studentId: c.id });
        });
      });
    });
    return out;
  }, [activeStudents, timetables, from, to]);

  const teacherBars = useMemo(() => {
    return therapists.map((t) => {
      const hrs = flatSessions.filter((sess) => sess.therapist === t.id).reduce((sum, sess) => sum + (Number(sess.hours) || 1), 0);
      const kids = activeStudents.filter((st) => (st.therapies || []).some((th) => th.th === t.id)).length;
      return {
        label: t.name,
        sub: `${kids} kids`,
        value: hrs,
        display: `${Math.round(hrs * 10) / 10} hrs`,
        color: '#0d9488',
        avatar: <Avatar id={t.avatar || t.id} name={t.name} role="teacher" size="xs" />,
      };
    }).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [therapists, flatSessions, activeStudents]);

  const funnelBars = [
    { label: 'Working', value: workingEnq.length, display: `${workingEnq.length}`, color: '#3b82f6' },
    { label: 'Won (Admitted)', value: wonEnq.length, display: `${wonEnq.length} (${conversionPct}%)`, color: '#064e3b' },
    { label: 'OPD Booked', value: bookedAppts.length, display: `${bookedAppts.length}`, color: '#f59e0b' },
    { label: 'Lost', value: lostEnq.length, display: `${lostEnq.length}`, color: '#94a3b8' },
  ];

  const pendingQr = qrProofs.filter((x) => x.status === 'Pending');
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
  const frontDeskShift = staffLoginLogs.find((l) => l.date === todayIso) || null;
  const presentCount = attendanceLogs.filter((l) => l.status === 'Present' && inRange(l.date)).length;

  const onExport = () => {
    exportExcel(
      'blessings-owner-summary.csv',
      ['Metric', 'Range', 'Value'],
      [
        ['Collected (INR)', preset, rangeCollected],
        ['Collection Rate (%)', preset, `${collectionRate}%`],
        ['Pending Dues (INR)', 'Open', pendingDuesTotal],
        ['Active Students', 'Current', activeStudents.length],
        ['Enquiries (Working / Won / Lost)', preset, `${workingEnq.length} / ${wonEnq.length} / ${lostEnq.length}`],
        ['Booked Sessions', preset, flatSessions.length],
        ['Present Attendance Logs', preset, presentCount],
      ]
    );
    toast('Exported Owner Dashboard summary to CSV');
  };

  return (
    <>
      <PageHeader
        title="Good day, Maninder"
        desc={`Visual business overview · ${from || to ? `${from ? formatDate(from) : 'Start'} – ${to ? formatDate(to) : 'End'}` : 'All Time'}`}
        actions={<Button size="sm" block={false} variant="outline" onClick={onExport}><IconDownload size={18} />Export</Button>}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        {['Today', 'This Week', 'This Month', 'All Time'].map((x) => (
          <Chip key={x} active={preset === x} onClick={() => setPreset(x)}>{x}</Chip>
        ))}
        <input
          className={p.select}
          type="date"
          aria-label="From date"
          value={preset === 'Custom' ? customFrom : from}
          onChange={(e) => { setPreset('Custom'); setCustomFrom(e.target.value); if (!customTo && to) setCustomTo(to); }}
        />
        <span className={s.muted}>to</span>
        <input
          className={p.select}
          type="date"
          aria-label="To date"
          value={preset === 'Custom' ? customTo : to}
          onChange={(e) => { setPreset('Custom'); setCustomTo(e.target.value); if (!customFrom && from) setCustomFrom(from); }}
        />
      </div>

      <StateView q={q} rows={6}>{() => (
        <>
          <div className={s.kpis}>
            <StatCard icon={IconCash} tone="accent" label={`Collected (${preset})`} value={formatINR(rangeCollected)} trend={`Today ${formatINR(collectedToday)} · ${collectionRate}% rate`} />
            <StatCard icon={IconAlertTriangle} tone="error" label="Pending dues" value={formatINR(pendingDuesTotal)} trend={`${pendingDuesList.length} open invoices · ${pendingQr.length} QR`} />
            <StatCard icon={IconUsers} tone="info" label="Active students" value={activeStudents.length} trend={`${conversionPct}% enquiry conv. (${preset})`} />
            <StatCard icon={IconCalendarEvent} label={`Sessions (${preset})`} value={flatSessions.length} trend={`${presentCount} attended · ${bookedAppts.length} OPD`} />
          </div>

          <div className={s.two}>
            <div className={s.panel}>
              <h3 className={s.pTitle}>Monthly Collections (6M Trend)<Button size="sm" block={false} variant="ghost" onClick={() => go('collections')}>Report</Button></h3>
              <div className={s.bars}>
                {monthlyBars.map((m) => {
                  const tot = m.online + m.offline;
                  return (
                    <div key={m.key} className={s.barCol} title={`${m.label}: ${formatINR(tot)}`}>
                      <div className={s.barStack} style={{ height: `${tot > 0 ? Math.max(8, (tot / maxBar) * 100) : 0}%` }}>
                        <i className={s.barOff} style={{ flex: m.offline || 0 }} />
                        <i className={s.barOn} style={{ flex: m.online || 0 }} />
                      </div>
                      <span className={s.barLbl}>{m.label}</span>
                    </div>
                  );
                })}
              </div>
              <div className={s.legend}>
                <span><i className={s.barOn} />Online Gateway</span>
                <span><i className={s.barOff} />UPI QR &amp; Cash/Bank</span>
              </div>
            </div>

            <div className={s.panel}>
              <h3 className={s.pTitle}>Revenue &amp; Dues Split ({preset})<Button size="sm" block={false} variant="ghost" onClick={() => go('dues')}>Dues</Button></h3>
              <DonutChart
                centerLabel="Billed"
                centerValue={formatINR(rangeBilled)}
                segments={[
                  { label: 'Online Gateway', value: modeSplit.online, color: '#064e3b' },
                  { label: 'UPI QR Verified', value: modeSplit.qr, color: '#0d9488' },
                  { label: 'Cash / Bank', value: modeSplit.offline, color: '#3b82f6' },
                  { label: 'Pending Dues', value: pendingDuesTotal, color: '#f59e0b' },
                ]}
              />
            </div>
          </div>

          <div className={s.two}>
            <div className={s.panel}>
              <h3 className={s.pTitle}>Enquiry &amp; OPD Funnel ({preset})<Button size="sm" block={false} variant="ghost" onClick={() => go('enquiries')}>Enquiries</Button></h3>
              <HorizontalBars items={funnelBars} emptyText="No enquiries in this date range." />
            </div>

            <div className={s.panel}>
              <h3 className={s.pTitle}>Teacher Workload ({preset})<Button size="sm" block={false} variant="ghost" onClick={() => go('staff')}>All staff</Button></h3>
              <HorizontalBars items={teacherBars} emptyText="No sessions booked in this date range." />
            </div>
          </div>

          <div className={s.two}>
            <div className={s.panel}>
              <h3 className={s.pTitle}>Action Required<Button size="sm" block={false} variant="ghost" onClick={() => go('qr-verify')}>QR verify</Button></h3>
              <div className={s.kv}>QR proofs awaiting verification<b>{pendingQr.length}</b></div>
              <div className={s.kv}>Pending leave requests<b>{pendingLeaves.length}</b></div>
              <div className={s.kv}>Front Desk shift today<b>{frontDeskShift ? `${frontDeskShift.status} (${frontDeskShift.loginAt})` : 'Not punched in'}</b></div>
              <div className={s.kv}>OPD &amp; PTM ({preset})<b>{bookedAppts.length} booked</b></div>
            </div>

            <div className={s.panel}>
              <h3 className={s.pTitle}>Receipts ({preset})<Button size="sm" block={false} variant="ghost" onClick={() => go('receipts')}>All receipts</Button></h3>
              {rangeReceipts.length ? rangeReceipts.slice(0, 4).map((r) => {
                const st = students.find((x) => x.id === r.studentId);
                return (
                  <div key={r.id} className={s.kv}>
                    <span><b>{st?.name || 'Student'}</b> <span className={s.muted}>· {r.no} · {formatDate(r.date)}</span></span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Badge>{r.mode}</Badge><b className={s.yes}>{formatINR(r.amount)}</b></span>
                  </div>
                );
              }) : <p className={s.muted}>No receipts in this date range.</p>}
            </div>
          </div>
        </>
      )}</StateView>
    </>
  );
}
