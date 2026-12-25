import { useSelector } from 'react-redux';
import { IconAlertTriangle, IconCalendarEvent, IconCash, IconQrcode, IconReceipt, IconUsers } from '@tabler/icons-react';
import { Badge, Button, StatCard, StateView } from '@shared/ui';
import { formatDate, formatINR } from '@shared/utils/format';
import {
  useGetAppointmentsQuery,
  useGetCollectionsReportQuery,
  useGetDashboardQuery,
  useGetDuesQuery,
  useGetQrProofsQuery,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-02', title: 'Dashboard', path: 'dashboard', section: 'Overview', states: ['default', 'loading', 'error'] };

const toRupees = (paise) => Math.round(Number(paise || 0) / 100);

function DonutChart({ segments, centerLabel, centerValue }) {
  const total = segments.reduce((sum, x) => sum + x.value, 0);
  const r = 46;
  const c = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', padding: '6px 0' }}>
      <svg width="124" height="124" viewBox="0 0 124 124" style={{ flexShrink: 0 }}>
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

export default function A02Dashboard() {
  const go = useGo();
  const { from, to } = useSelector((st) => st.filters);
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const dashQ = useGetDashboardQuery();
  const colQ = useGetCollectionsReportQuery(from && to ? { from, to } : {});
  const qrQ = useGetQrProofsQuery({ status: 'pending' });
  const duesQ = useGetDuesQuery();
  const apptQ = useGetAppointmentsQuery({ date: todayIst });

  const dash = dashQ.data || {};
  const col = colQ.data || {};
  const bySource = col.bySource || dash.collections?.bySource || { cash: 0, upi_qr: 0, gateway: 0 };
  const periodTotalPaise = col.totalPaise ?? dash.collections?.monthPaise ?? 0;

  const qrList = Array.isArray(qrQ.data) ? qrQ.data : qrQ.data?.items || [];
  const duesList = Array.isArray(duesQ.data) ? duesQ.data : duesQ.data?.items || [];
  const apptsList = Array.isArray(apptQ.data) ? apptQ.data : apptQ.data?.items || [];

  const segments = [
    { label: 'Cash', value: toRupees(bySource.cash), color: '#0F6E6E' },
    { label: 'UPI QR', value: toRupees(bySource.upi_qr), color: '#F4A230' },
    { label: 'Online', value: toRupees(bySource.gateway), color: '#1D5FBF' },
  ];

  const kpiStyle = {
    all: 'unset',
    cursor: 'pointer',
    display: 'block',
    textAlign: 'left',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, flex: '1 1 0%', minHeight: 0, overflowY: 'auto' }}>
      <StateView q={dashQ} rows={4}>
        {() => (
          <>
            <div className={s.stats}>
              <button type="button" style={kpiStyle} onClick={() => go('collections')}>
                <StatCard
                  icon={IconCash}
                  label="Collected (Period)"
                  value={formatINR(toRupees(periodTotalPaise))}
                  trend={`Today: ${formatINR(toRupees(dash.collections?.todayPaise))}`}
                  tone="brand"
                />
              </button>
              <button type="button" style={kpiStyle} onClick={() => go('dues')}>
                <StatCard
                  icon={IconAlertTriangle}
                  label="Total Dues"
                  value={formatINR(toRupees(dash.dues?.totalDuePaise))}
                  trend={`${dash.dues?.overdueCount || 0} overdue`}
                  tone="warn"
                />
              </button>
              <button type="button" style={kpiStyle} onClick={() => go('qr-verify')}>
                <StatCard
                  icon={IconQrcode}
                  label="Pending QR Proofs"
                  value={String(dash.pendingQr?.count ?? qrList.length)}
                  trend={`${formatINR(toRupees(dash.pendingQr?.sumPaise))} to verify`}
                  tone="accent"
                />
              </button>
              <button type="button" style={kpiStyle} onClick={() => go('students')}>
                <StatCard
                  icon={IconUsers}
                  label="Active Students"
                  value={String(dash.activeStudents ?? 0)}
                  trend={`${dash.todayAppointments ?? apptsList.length} OPD/PTM today`}
                  tone="info"
                />
              </button>
            </div>

            <div className={s.half}>
              <div className={s.panel}>
                <h3 className={s.pTitle}>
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

              <div className={s.panel}>
                <h3 className={s.pTitle}>
                  <span>Money To-Dos &amp; Quick Actions</span>
                  <Button size="xs" block={false} onClick={() => go('record-payment')}>
                    Record payment
                  </Button>
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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

            <div className={s.panel}>
              <h3 className={s.pTitle}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {apptsList.slice(0, 6).map((a) => (
                    <div key={a.id} className={s.kv}>
                      <span>
                        <b>{a.childName || a.studentName || 'Appointment'}</b> · {a.kind || 'OPD'}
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
