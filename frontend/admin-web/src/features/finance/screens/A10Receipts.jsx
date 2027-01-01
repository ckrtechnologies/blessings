import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconFileTypePdf, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { useGetReceiptsQuery } from '../../../store/adminApi';
import { openReceiptPdf } from '../utils/openReceiptPdf';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-10', title: 'Receipts', path: 'receipts', section: 'Fees', states: ['default', 'loading', 'error'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);
const toIso = (val) => {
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

export default function A10Receipts() {
  const toast = useToast();
  const accessToken = useSelector((st) => st.auth.accessToken);
  const [term, setTerm] = useState('');
  const [source, setSource] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const queryArgs = {};
  if (term.trim()) queryArgs.q = term.trim();
  if (source !== 'all') queryArgs.source = source;
  if (from) queryArgs.from = from;
  if (to) queryArgs.to = to;

  const recQ = useGetReceiptsQuery(queryArgs);

  const rows = useMemo(() => {
    const list = Array.isArray(recQ.data) ? recQ.data : recQ.data?.items || [];
    return list.map((r) => ({
      ...r,
      amountRs: toRs(r.amountPaise),
      monthYm: toIso(r.month).slice(0, 7),
      receivedIso: toIso(r.receivedOn),
      issuedLabel: formatDateTimeIst(r.issuedAt || r.receivedOn),
      modeLabel: String(r.source || '-').replace(/_/g, ' ').toUpperCase(),
    }));
  }, [recQ.data]);

  const totalRs = rows.reduce((sum, r) => sum + r.amountRs, 0);
  const hdrs = ['S.No', 'Receipt No', 'Date & Time', 'Admission No', 'Student', 'Fee Month', 'Amount', 'Mode', 'Recorded By', 'Paid On'];
  const rws = rows.map((r, i) => [
    i + 1,
    r.no,
    r.issuedLabel,
    r.admissionNo || '—',
    r.studentName || '—',
    monthLabel(r.monthYm),
    r.amountRs,
    r.modeLabel,
    r.recordedByName || '—',
    formatDate(r.receivedIso),
  ]);

  return (
    <DataTable
      q={recQ}
      rows={rows}
      title={`Receipts Register (${rows.length} · ${formatINR(totalRs)})`}
      activeFilterCount={(term.trim() ? 1 : 0) + (source !== 'all' ? 1 : 0) + (from ? 1 : 0) + (to ? 1 : 0)}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        { key: 'no', label: 'Receipt No', sortValue: (r) => r.no || '', render: (r) => <b>{r.no}</b> },
        { key: 'issuedAt', label: 'Date & Time', sortValue: (r) => r.issuedAt || r.receivedIso || '', render: (r) => r.issuedLabel },
        { key: 'studentName', label: 'Student', sortValue: (r) => r.studentName || '', render: (r) => <span><b>{r.studentName}</b> <span className={s.muted}>({r.admissionNo})</span></span> },
        { key: 'monthYm', label: 'Fee Month', sortValue: (r) => r.monthYm, render: (r) => monthLabel(r.monthYm) },
        { key: 'amountRs', label: 'Amount', num: true, sortValue: (r) => r.amountRs, render: (r) => <b style={{ color: 'var(--color-success)' }}>{formatINR(r.amountRs)}</b> },
        { key: 'modeLabel', label: 'Mode', sortValue: (r) => r.modeLabel, render: (r) => <Badge>{r.modeLabel}</Badge> },
        { key: 'recordedByName', label: 'Recorded By', sortValue: (r) => r.recordedByName || '', render: (r) => r.recordedByName || '—' },
        { key: 'receivedIso', label: 'Paid On', sortValue: (r) => r.receivedIso, render: (r) => formatDate(r.receivedIso) },
        {
          key: 'actions',
          label: 'Receipt',
          sort: false,
          render: (r) => (
            <Button size="xs" block={false} onClick={() => openReceiptPdf(accessToken, r.id, r.no, toast)}>
              <IconFileTypePdf size={13} />PDF
            </Button>
          ),
        },
      ]}
      toolbar={
        <>
          <label className={s.search}>
            <IconSearch size={16} />
            <input placeholder="Search receipt no or student…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          <input className={s.select} type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className={s.select} type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
          {[
            ['all', 'All'],
            ['cash', 'Cash'],
            ['upi_qr', 'UPI-QR'],
            ['gateway', 'Online'],
            ['cheque', 'Cheque'],
            ['transfer', 'Transfer'],
          ].map(([val, lbl]) => (
            <Chip key={val} active={source === val} onClick={() => setSource(val)}>{lbl}</Chip>
          ))}
        </>
      }
      empty="No receipts found"
      emptyText="No issued fee receipts match the current filters."
      onExportCsv={() => { exportExcel('blessings-receipts.csv', hdrs, rws); toast('Exported receipts to CSV'); }}
      onExportPdf={() => { if (!exportPdf('Blessings — Receipts Register', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
    />
  );
}
