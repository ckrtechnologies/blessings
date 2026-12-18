import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-05', title: 'Students', path: 'students', section: 'Students', states: ['default', 'loading', 'empty', 'error'] };

export default function A05Students() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, fees } = useProtoStore();
  const [stFilter, setStFilter] = useState('Active');
  const [term, setTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };
  const therapyName = (id) => (specialities.find((sp) => sp.id === id) || {}).name || id;

  const enriched = useMemo(() => {
    return students.map((x) => {
      const dues = fees
        .filter((f) => f.studentId === x.id)
        .reduce((sum, f) => sum + Math.max(0, f.amount - (f.discount || 0) - (f.paid || 0)), 0);
      return { ...x, dues };
    });
  }, [students, fees]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((x) => {
      if (stFilter !== 'All' && x.status !== stFilter) return false;
      if (term && !(x.name + x.adm + x.parent + x.phone).toLowerCase().includes(term.toLowerCase())) return false;
      if (fromDate && (!x.since || x.since < fromDate)) return false;
      if (toDate && (!x.since || x.since > toDate)) return false;
      return true;
    });
  }, [q.data, stFilter, term, fromDate, toDate]);

  const exportHeaders = ['S.No', 'Admission No', 'Student', 'Age', 'Parent', 'Phone', 'Therapies', 'Plan (hrs/day)', 'Admitted On', 'Pending Due', 'Status'];
  const exportRows = rows.map((x, i) => [
    i + 1,
    x.adm,
    x.name,
    x.age,
    x.parent,
    x.phone,
    (x.therapies || []).map((t) => `${therapyName(t.t)} (${therapistById(t.th).name})`).join(', '),
    x.hours,
    x.since,
    x.dues,
    x.status,
  ]);
  const onCsv = () => { exportExcel('blessings-admin-students.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} students to CSV`); };
  const onPdf = () => { if (!exportPdf('Students Directory', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Student', sortValue: (x) => x.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.avatar || x.id} name={x.name} size="xs" /><span><b>{x.name}</b> <span className={p.muted}>({x.adm} · {x.age}y)</span></span></span> },
    { key: 'parent', label: 'Parent', sortValue: (x) => x.parent, render: (x) => <span>{x.parent} <span className={p.muted}>· {x.phone}</span></span> },
    { key: 'therapies', label: 'Therapy · Teacher', sort: false, render: (x) => (x.therapies || []).map((t) => `${therapyName(t.t)} · ${therapistById(t.th).name}`).join(', ') },
    { key: 'hours', label: 'Plan', num: true, render: (x) => `${x.hours} hrs/day` },
    { key: 'dues', label: 'Dues', num: true, render: (x) => <span className={x.dues > 0 ? p.money : p.yes}>{x.dues > 0 ? formatINR(x.dues) : 'Nil'}</span> },
    { key: 'since', label: 'Admitted', render: (x) => (x.since ? formatDate(x.since) : '—') },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
  ];

  const activeFilters = (stFilter !== 'Active' ? 1 : 0) + (term ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Students"
        desc="Complete student directory with therapy plans, fee dues, and Student 360 oversight."
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(x) => go(`student/${x.id}`)}
        empty="No students admitted yet"
        emptyText="Admit a student here or from Front Desk to view them in Super Admin."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, admission no. or parent…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className={p.select} type="date" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          {(fromDate || toDate) && <Button size="sm" block={false} variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>Clear</Button>}
          {['Active', 'Paused', 'All'].map((x) => <Chip key={x} active={stFilter === x} onClick={() => setStFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
