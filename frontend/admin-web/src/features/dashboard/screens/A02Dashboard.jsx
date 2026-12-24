// A-02 Owner Dashboard — matches prototype/admin-panel/features/dashboard/screens/A02Dashboard.jsx
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconCash,
  IconQrcode,
  IconUsers,
} from '@tabler/icons-react';
import { Button, StatCard } from '../../../shared/ui/index.js';
import { formatINR } from '../../../shared/utils/format.js';
import { useGetCollectionsQuery, useGetDashboardQuery } from '../api.js';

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
            <div
              key={seg.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 13,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <i
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: seg.color,
                    display: 'inline-block',
                  }}
                />
                <span>{seg.label}</span>
              </span>
              <b>
                {formatINR(seg.value)} <span style={{ color: 'var(--text-muted)' }}>({pct}%)</span>
              </b>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function A02Dashboard() {
  const navigate = useNavigate();
  const { startDate, endDate, dateRange } = useSelector((st) => st.filters);
  const { data: dashRes, isLoading, isError, refetch } = useGetDashboardQuery();
  const { data: colRes } = useGetCollectionsQuery({ from: startDate, to: endDate });

  if (isLoading) {
    return (
      <div style={{ padding: 24, color: 'var(--text-secondary)' }}>
        Loading Owner Dashboard…
      </div>
    );
  }

  if (isError) {
    return (
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>Unable to load dashboard metrics. Please check your connection.</span>
        <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  const d = dashRes?.data || {};
  const c = colRes?.data || {};
  const bySource = c.bySource || d.collections?.bySource || { gateway: 0, upi_qr: 0, cash: 0, other: 0 };
  const totalFiltered = c.totalPaise ?? d.collections?.monthPaise ?? 0;

  const segments = [
    { label: 'Gateway (Online)', value: bySource.gateway || 0, color: '#0F6E6E' },
    { label: 'UPI QR', value: bySource.upi_qr || 0, color: '#1D5FBF' },
    { label: 'Cash', value: bySource.cash || 0, color: '#F4A230' },
    { label: 'Cheque / Bank', value: bySource.other || 0, color: '#6B7785' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Strictly <= 4 clickable KPI tiles per ckr-frontend-web */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
        }}
      >
        <StatCard
          title="Collections"
          value={formatINR(totalFiltered)}
          sub={`Range: ${dateRange === 'today' ? 'Today' : dateRange === '7days' ? '7 Days' : dateRange === '30days' ? '30 Days' : 'All Time'} · Today ${formatINR(d.collections?.todayPaise || 0)}`}
          icon={IconCash}
          onClick={() => navigate('/collections')}
        />
        <StatCard
          title="Fee Dues"
          value={formatINR(d.dues?.totalDuePaise || 0)}
          sub={`${d.dues?.overdueCount || 0} overdue invoices`}
          icon={IconAlertTriangle}
          onClick={() => navigate('/dues')}
        />
        <StatCard
          title="Pending QR"
          value={String(d.pendingQr?.count || 0)}
          sub={`${formatINR(d.pendingQr?.sumPaise || 0)} awaiting verification`}
          icon={IconQrcode}
          onClick={() => navigate('/qr-verify')}
        />
        <StatCard
          title="Active Students"
          value={String(d.activeStudents || 0)}
          sub={`${d.todayAppointments || 0} OPD/PTM appointments today`}
          icon={IconUsers}
          onClick={() => navigate('/students')}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 16,
        }}
      >
        <section
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 18,
            boxShadow: 'var(--shadow-e1)',
          }}
        >
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>
            Collections by Payment Mode
          </h3>
          <DonutChart
            segments={segments}
            centerLabel="TOTAL"
            centerValue={formatINR(totalFiltered)}
          />
        </section>

        <section
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 18,
            boxShadow: 'var(--shadow-e1)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Button onClick={() => navigate('/qr-verify')}>
              <IconQrcode size={16} /> Review QR Proofs ({d.pendingQr?.count || 0})
            </Button>
            <Button variant="secondary" onClick={() => navigate('/appointments')}>
              <IconCalendarEvent size={16} /> OPD & PTM Calendar
            </Button>
            <Button variant="secondary" onClick={() => navigate('/record-payment')}>
              <IconCash size={16} /> Record Offline Payment
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
