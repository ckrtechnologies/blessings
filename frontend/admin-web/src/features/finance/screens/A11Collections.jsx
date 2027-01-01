import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IconBuildingBank, IconCash, IconCreditCard, IconFileTypePdf, IconQrcode, IconRotate, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Segmented } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { setDateRange } from '../../../store/filtersSlice';
import { useGetCollectionsReportQuery, useGetReceiptsQuery, useGetStudentsQuery } from '../../../store/adminApi';
import { openReceiptPdf } from '../utils/openReceiptPdf';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-11', title: 'Collection Report', path: 'collections', section: 'Fees', states: ['default', 'loading', 'error'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);

const toIstIso = (val) => {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dt = val instanceof Date ? val : new Date(str);
  return Number.isNaN(dt.getTime()) ? str.slice(0, 10) : dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const formatDateTimeIst = (val) => {
  if (!val) return '—';
  const dt = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(dt.getTime())) return String(val);
  const d = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const t = dt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
  return `${d}, ${t}`;
};

function CompactKpi({ icon: Icon, label, value, sub, bg, fg }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        background: 'var(--color-bg-surface)',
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
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {label}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'nowrap' }}>
          <b style={{ fontSize: 17, fontWeight: 800, color: 'var(--color-text-primary)', whiteSpace: 'nowrap' }}>{value}</b>
          {sub && <small style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>{sub}</small>}
        </div>
      </div>
    </div>
  );
}

export default function A11Collections() {
  const toast = useToast();
  const dispatch = useDispatch();
  const accessToken = useSelector((st) => st.auth.accessToken);
  const { dateRange, from: globalFrom, to: globalTo } = useSelector((st) => st.filters);

  const [viewMode, setViewMode] = useState('transactions');
  const [term, setTerm] = useState('');
  const [source, setSource] = useState('all');

  const from = globalFrom || '';
  const to = globalTo || '';

  const reportArgs = {};
  if (from) reportArgs.from = from;
  if (to) reportArgs.to = to;

  const receiptArgs = {};
  if (term.trim()) receiptArgs.q = term.trim();
  if (source !== 'all') receiptArgs.source = source;
  if (from) receiptArgs.from = from;
  if (to) receiptArgs.to = to;

  const colQ = useGetCollectionsReportQuery(reportArgs);
  const recQ = useGetReceiptsQuery(receiptArgs);
  const stQ = useGetStudentsQuery();

  const studentAvatarMap = useMemo(() => {
    const list = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
    return new Map(list.map((st) => [st.id, st.avatarUrl || st.id]));
  }, [stQ.data]);

  const txRows = useMemo(() => {
    const list = Array.isArray(recQ.data) ? recQ.data : recQ.data?.items || [];
    return list.map((r) => ({
      ...r,
      amountRs: toRs(r.amountPaise),
      monthYm: toIstIso(r.month).slice(0, 7),
      receivedIso: toIstIso(r.receivedOn),
      issuedLabel: formatDateTimeIst(r.issuedAt || r.receivedOn),
      modeLabel: String(r.source || '-').replace(/_/g, ' ').toUpperCase(),
    }));
  }, [recQ.data]);

  const dailyRows = useMemo(() => {
    const list = colQ.data?.byDay || [];
    return list
      .filter((r) => source === 'all' || r.source === source)
      .map((r) => ({
        dateIso: toIstIso(r.receivedOn),
        source: r.source,
        modeLabel: String(r.source || '-').replace(/_/g, ' ').toUpperCase(),
        amountRs: toRs(r.totalPaise),
      }));
  }, [colQ.data?.byDay, source]);

  const totals = useMemo(() => {
    const byMode = { cash: 0, upi_qr: 0, gateway: 0, other: 0 };
    let total = 0;
    for (const r of txRows) {
      total += r.amountRs;
      if (r.source === 'cash' || r.source === 'upi_qr' || r.source === 'gateway') {
        byMode[r.source] += r.amountRs;
      } else {
        byMode.other += r.amountRs;
      }
    }
    return { total, ...byMode };
  }, [txRows]);

  const pct = (val) => (totals.total > 0 ? `${Math.round((val / totals.total) * 100)}%` : '0%');
  const hasFilters = Boolean(term.trim() || source !== 'all' || dateRange !== 'this_month');
  const activeFilterCount = (term.trim() ? 1 : 0) + (source !== 'all' ? 1 : 0) + (dateRange === 'custom' ? 1 : 0);

  const txHdrs = ['S.No', 'Receipt No', 'Date & Time', 'Student', 'Fee Month', 'Mode', 'Amount'];
  const txRws = txRows.map((r, i) => [i + 1, r.no, r.issuedLabel, r.studentName || '—', monthLabel(r.monthYm), r.modeLabel, r.amountRs]);

  const dayHdrs = ['S.No', 'Date', 'Payment Mode', 'Total Collected'];
  const dayRws = dailyRows.map((r, i) => [i + 1, formatDate(r.dateIso), r.modeLabel, r.amountRs]);

  const toolbar = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <label className={s.search} style={{ minWidth: 210, maxWidth: 250, height: 34 }}>
          <IconSearch size={15} />
          <input placeholder="Search student or receipt…" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
        {[
          ['today', 'Today'],
          ['this_week', 'This Week'],
          ['this_month', 'This Month'],
          ['all', 'All Time'],
        ].map(([val, lbl]) => (
          <Chip key={val} active={dateRange === val} onClick={() => dispatch(setDateRange(val))}>{lbl}</Chip>
        ))}
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
          From
          <input
            className={s.select}
            style={{ height: 34 }}
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => dispatch(setDateRange({ range: 'custom', from: e.target.value, to }))}
          />
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
          To
          <input
            className={s.select}
            style={{ height: 34 }}
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => dispatch(setDateRange({ range: 'custom', from, to: e.target.value }))}
          />
        </label>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {[
          ['all', 'All Modes'],
          ['cash', 'Cash'],
          ['upi_qr', 'UPI-QR'],
          ['gateway', 'Online'],
          ['cheque', 'Cheque'],
          ['transfer', 'Transfer'],
        ].map(([val, lbl]) => (
          <Chip key={val} active={source === val} onClick={() => setSource(val)}>{lbl}</Chip>
        ))}
        <Button
          size="xs"
          block={false}
          variant="outline"
          disabled={!hasFilters}
          onClick={() => {
            setTerm('');
            setSource('all');
            dispatch(setDateRange('this_month'));
          }}
        >
          <IconRotate size={13} />Reset
        </Button>
        <span style={{ marginLeft: 'auto', flex: 'none' }}>
          <Segmented
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'transactions', label: `Transactions (${txRows.length})` },
              { value: 'daily', label: `Daily Summary (${dailyRows.length})` },
            ]}
          />
        </span>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: '1 1 0%', minHeight: 0 }}>
      <div className={s.kpis} style={{ flex: 'none', marginBottom: 0, gap: 10 }}>
        <CompactKpi
          icon={IconCash}
          label="Total Collected"
          value={formatINR(totals.total)}
          sub={`${txRows.length} receipts`}
          bg="var(--color-action-primary-soft)"
          fg="var(--color-text-brand)"
        />
        <CompactKpi
          icon={IconCash}
          label="Cash"
          value={formatINR(totals.cash)}
          sub={pct(totals.cash)}
          bg="var(--color-success-bg)"
          fg="var(--color-success)"
        />
        <CompactKpi
          icon={IconQrcode}
          label="UPI-QR"
          value={formatINR(totals.upi_qr)}
          sub={pct(totals.upi_qr)}
          bg="var(--color-warning-bg)"
          fg="var(--color-warning)"
        />
        <CompactKpi
          icon={totals.other > 0 ? IconBuildingBank : IconCreditCard}
          label={totals.other > 0 ? 'Online / Bank' : 'Online'}
          value={formatINR(totals.gateway + totals.other)}
          sub={pct(totals.gateway + totals.other)}
          bg="var(--color-info-bg)"
          fg="var(--color-info)"
        />
      </div>

      {viewMode === 'transactions' ? (
        <DataTable
          q={recQ}
          rows={txRows}
          activeFilterCount={activeFilterCount}
          columns={[
            { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
            { key: 'no', label: 'Receipt No', sortValue: (r) => r.no || '', render: (r) => <b>{r.no}</b> },
            { key: 'issuedAt', label: 'Date & Time', sortValue: (r) => r.issuedAt || r.receivedIso || '', render: (r) => r.issuedLabel },
            {
              key: 'studentName',
              label: 'Student',
              sortValue: (r) => r.studentName || '',
              render: (r) => (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Avatar id={studentAvatarMap.get(r.studentId) || r.studentId} name={r.studentName} size="xs" />
                  <b>{r.studentName || '—'}</b>
                </span>
              ),
            },
            { key: 'monthYm', label: 'Fee Month', sortValue: (r) => r.monthYm, render: (r) => monthLabel(r.monthYm) },
            { key: 'modeLabel', label: 'Mode', sortValue: (r) => r.modeLabel, render: (r) => <Badge>{r.modeLabel}</Badge> },
            { key: 'recordedByName', label: 'Recorded By', sortValue: (r) => r.recordedByName || '', render: (r) => r.recordedByName || '—' },
            { key: 'amountRs', label: 'Amount', num: true, sortValue: (r) => r.amountRs, render: (r) => <b style={{ color: 'var(--color-success)' }}>{formatINR(r.amountRs)}</b> },
            {
              key: 'pdf',
              label: 'Receipt',
              sort: false,
              render: (r) => (
                <Button size="xs" block={false} onClick={() => openReceiptPdf(accessToken, r.id, r.no, toast)}>
                  <IconFileTypePdf size={13} />PDF
                </Button>
              ),
            },
          ]}
          toolbar={toolbar}
          empty="No collections in this period"
          emptyText="No payments match the selected date range and filters."
          onExportCsv={() => { exportExcel('blessings-collections-transactions.csv', txHdrs, txRws); toast('Exported collections to CSV'); }}
          onExportPdf={() => { if (!exportPdf('Blessings — Collection Transactions', txHdrs, txRws)) toast.error('Allow popups to export PDF'); }}
        />
      ) : (
        <DataTable
          q={colQ}
          rows={dailyRows}
          activeFilterCount={activeFilterCount}
          columns={[
            { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
            { key: 'dateIso', label: 'Date', sortValue: (r) => r.dateIso, render: (r) => <b>{formatDate(r.dateIso)}</b> },
            { key: 'modeLabel', label: 'Payment Mode', sortValue: (r) => r.modeLabel, render: (r) => <Badge>{r.modeLabel}</Badge> },
            { key: 'amountRs', label: 'Total Collected', num: true, sortValue: (r) => r.amountRs, render: (r) => <b style={{ color: 'var(--color-success)' }}>{formatINR(r.amountRs)}</b> },
          ]}
          toolbar={toolbar}
          empty="No daily summaries in this period"
          emptyText="No payments recorded for the selected date range."
          onExportCsv={() => { exportExcel('blessings-collections-daily.csv', dayHdrs, dayRws); toast('Exported daily summary to CSV'); }}
          onExportPdf={() => { if (!exportPdf('Blessings — Daily Collections Summary', dayHdrs, dayRws)) toast.error('Allow popups to export PDF'); }}
        />
      )}
    </div>
  );
}
