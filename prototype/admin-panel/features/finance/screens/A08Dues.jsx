import { useMemo, useState } from 'react';
import { IconCash, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-08', title: 'Dues & Overdue', path: 'dues', section: 'Fees', states: ['default', 'loading', 'empty', 'error'] };

export default function A08Dues() {
  const go = useGo();
  const toast = useToast();
  const { students, fees } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');

  const unpaid = useMemo(() => {
    return fees
      .map((f) => {
        const st = students.find((x) => x.id === f.studentId) || { id: f.studentId, name: 'Student', adm: '—', parent: '—', phone: '—' };
        const net = Math.max(0, f.amount - (f.discount || 0));
        const balance = Math.max(0, net - (f.paid || 0));
        return { ...f, st, net, balance };
      })
      .filter((x) => x.balance > 0);
  }, [fees, students]);

  const q = useMockQuery(() => unpaid, [unpaid]);
  const rows = useMemo(() => {
    return (q.data || []).filter((x) => {
      if (statusFilter !== 'All' && x.status !== statusFilter) return false;
      if (term && !(x.st.name + x.st.adm + x.st.parent + x.st.phone).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const exportHeaders = ['S.No', 'Student', 'Admission No', 'Parent', 'Phone', 'Month', 'Due Date', 'Fee', 'Paid', 'Balance Due', 'Status'];
  const exportRows = rows.map((x, i) => [i + 1, x.st.name, x.st.adm, x.st.parent, x.st.phone, monthLabel(x.month), x.dueDate, x.net, x.paid || 0, x.balance, x.status]);
  const onCsv = () => { exportExcel('blessings-admin-dues.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} dues to CSV`); };
  const onPdf = () => { if (!exportPdf('Pending Dues & Overdue', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Student', sortValue: (x) => x.st.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.st.avatar || x.studentId} name={x.st.name} size="xs" /><span><b>{x.st.name}</b> <span className={p.muted}>({x.st.adm})</span></span></span> },
    { key: 'parent', label: 'Parent', sortValue: (x) => x.st.parent, render: (x) => <span>{x.st.parent} <span className={p.muted}>· {x.st.phone}</span></span> },
    { key: 'month', label: 'Month', render: (x) => monthLabel(x.month) },
    { key: 'dueDate', label: 'Due Date', render: (x) => formatDate(x.dueDate) },
    { key: 'balance', label: 'Balance Due', num: true, sortValue: (x) => x.balance, render: (x) => <span className={p.money}>{formatINR(x.balance)}</span> },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: () => (
      <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={(ev) => { ev.stopPropagation(); go('record-payment'); }}>
        <IconCash size={14} />Record
      </button>
    ) },
  ];

  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Dues & Overdue"
        desc="Students with pending or overdue fee balances. Record cash/bank payments or verify UPI QR proofs."
        actions={<Button size="sm" block={false} onClick={() => go('record-payment')}><IconCash size={16} />Record payment</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(x) => go(`student/${x.studentId}`)}
        empty="No dues pending"
        emptyText="All admitted students' fees are settled."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, admission no. or parent…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Due', 'Part paid', 'Overdue'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
