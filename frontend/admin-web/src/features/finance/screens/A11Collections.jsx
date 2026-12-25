import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconBuildingBank, IconCash, IconCreditCard, IconQrcode } from '@tabler/icons-react';
import { Badge, Button, StatCard } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { useGetCollectionsReportQuery } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-11', title: 'Collection Report', path: 'collections', section: 'Fees', states: ['default', 'loading', 'error'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);
const toIso = (val) => {
  if (!val) return '';
  if (val instanceof Date) return val.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(val);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};

export default function A11Collections() {
  const toast = useToast();
  const globalRange = useSelector((st) => st.filters);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const from = customFrom || globalRange.from || '';
  const to = customTo || globalRange.to || '';
  const colQ = useGetCollectionsReportQuery(from && to ? { from, to } : {});

  const data = colQ.data || {};
  const bySource = data.bySource || { cash: 0, upi_qr: 0, gateway: 0, other: 0 };

  const rows = useMemo(() => {
    const list = data.byDay || [];
    return list.map((r) => ({
      dateIso: toIso(r.receivedOn),
      source: String(r.source || '-').replace(/_/g, ' ').toUpperCase(),
      amountRs: toRs(r.totalPaise),
    }));
  }, [data.byDay]);

  const hdrs = ['S.No', 'Date', 'Payment Mode', 'Total Collected'];
  const rws = rows.map((r, i) => [i + 1, formatDate(r.dateIso), r.source, r.amountRs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
      <div className={s.stats} style={{ flex: 'none' }}>
        <StatCard icon={IconCash} label="Total Collected" value={formatINR(toRs(data.totalPaise))} trend={`${data.from ? formatDate(data.from) : 'Start'} – ${data.to ? formatDate(data.to) : 'Today'}`} tone="brand" />
        <StatCard icon={IconCash} label="Cash" value={formatINR(toRs(bySource.cash))} tone="brand" />
        <StatCard icon={IconQrcode} label="UPI-QR" value={formatINR(toRs(bySource.upi_qr))} tone="accent" />
        <StatCard icon={IconCreditCard} label="Online (Gateway)" value={formatINR(toRs(bySource.gateway))} tone="info" />
      </div>

      <DataTable
        q={colQ}
        rows={rows}
        title={`Daily Collections Breakdown (${rows.length})`}
        activeFilterCount={(customFrom ? 1 : 0) + (customTo ? 1 : 0)}
        columns={[
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
          { key: 'dateIso', label: 'Date', sortValue: (r) => r.dateIso, render: (r) => <b>{formatDate(r.dateIso)}</b> },
          { key: 'source', label: 'Payment Mode', sortValue: (r) => r.source, render: (r) => <Badge>{r.source}</Badge> },
          { key: 'amountRs', label: 'Total Collected', num: true, sortValue: (r) => r.amountRs, render: (r) => <b style={{ color: 'var(--color-success)' }}>{formatINR(r.amountRs)}</b> },
        ]}
        toolbar={
          <>
            <input className={s.select} type="date" aria-label="From date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
            <input className={s.select} type="date" aria-label="To date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            {(customFrom || customTo) && (
              <Button size="sm" block={false} variant="ghost" onClick={() => { setCustomFrom(''); setCustomTo(''); }}>
                Reset dates
              </Button>
            )}
            {bySource.other > 0 && (
              <Badge tone="neutral">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <IconBuildingBank size={13} />Cheque/Transfer: {formatINR(toRs(bySource.other))}
                </span>
              </Badge>
            )}
          </>
        }
        empty="No collections in this period"
        emptyText="No payments recorded for the selected date range."
        onExportCsv={() => { exportExcel('blessings-collections.csv', hdrs, rws); toast('Exported collections to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Collections Report', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />
    </div>
  );
}
