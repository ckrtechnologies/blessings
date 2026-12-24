import { useMemo, useState } from 'react';
import { IconDownload, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf, exportReceiptPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-10', title: 'Receipts', path: 'receipts', section: 'Fees', states: ['default', 'loading', 'empty'] };
const MODES = ['Cash', 'UPI QR', 'Online Gateway', 'Cheque', 'Bank Transfer'].map((m) => ({ value: m, label: m }));

export default function A10Receipts() {
  const go = useGo();
  const toast = useToast();
  const { students, receipts } = useProtoStore();
  const [mode, setMode] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [term, setTerm] = useState('');

  const enriched = useMemo(() => {
    return (receipts || []).map((r) => {
      const st = students.find((x) => x.id === r.studentId) || { id: r.studentId, name: 'Student', adm: '—' };
      return { ...r, st };
    });
  }, [receipts, students]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (mode !== 'all' && r.mode !== mode) return false;
      if (fromDate && (!r.date || r.date < fromDate)) return false;
      if (toDate && (!r.date || r.date > toDate)) return false;
      if (term && !(r.no + r.st.name + r.st.adm + (r.ref || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, mode, fromDate, toDate, term]);

  const exportHeaders = ['S.No', 'Receipt No', 'Date', 'Student', 'Admission No', 'Mode', 'Ref / UTR', 'Amount', 'Entered By'];
  const exportRows = rows.map((r, i) => [i + 1, r.no, r.date, r.st.name, r.st.adm, r.mode, r.ref || '—', r.amount, r.enteredBy || 'Super Admin']);
  const onCsv = () => { exportExcel('blessings-receipts.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} receipts to CSV`); };
  const onPdf = () => { if (!exportPdf('Fee Receipts', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'no', label: 'Receipt No', render: (r) => <b>{r.no}</b> },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'student', label: 'Student', sortValue: (r) => r.st.name, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={r.st.avatar || r.studentId} name={r.st.name} size="xs" /><span><b>{r.st.name}</b> <span className={p.muted}>({r.st.adm})</span></span></span> },
    { key: 'mode', label: 'Mode', render: (r) => <Badge>{r.mode}</Badge> },
    { key: 'ref', label: 'Ref / UTR', render: (r) => r.ref || '—' },
    { key: 'amount', label: 'Amount', num: true, render: (r) => <span className={p.yes}>{formatINR(r.amount)}</span> },
    { key: 'enteredBy', label: 'Entered By', render: (r) => r.enteredBy || 'Super Admin' },
    { key: 'act', label: 'Receipt PDF', num: true, sort: false, render: (r) => (
      <span className={p.tblActs} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={p.tblBtn} onClick={() => { if (!exportReceiptPdf(r, r.st)) toast('Allow popups to download receipt PDF'); }}><IconDownload size={14} />Download PDF</button>
      </span>
    ) },
  ];

  const activeFilters = (mode !== 'all' ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader title="Receipts" desc="All official fee receipts issued by Blessings (sequential FY numbering)." />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(r) => go(`student/${r.studentId}`)}
        empty="No receipts issued yet"
        emptyText="Record a payment or verify a UPI QR proof to generate receipts."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search receipt no., student or UTR…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <SearchSelect compact allowAll allLabel="All Modes" value={mode} onChange={setMode} options={MODES} />
          <input className={p.select} type="date" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className={p.select} type="date" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          {(fromDate || toDate) && <Button size="sm" block={false} variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>Clear</Button>}
        </>}
      />
    </>
  );
}
