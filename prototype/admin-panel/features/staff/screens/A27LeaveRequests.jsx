import { useMemo, useState } from 'react';
import { IconCheck, IconSearch, IconX } from '@tabler/icons-react';
import { Avatar, Badge, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-27', title: 'Leave Requests', path: 'leave-requests', section: 'Staff', states: ['default', 'loading', 'empty'] };

export default function A27LeaveRequests() {
  const toast = useToast();
  const { leaveRequests, therapists, approveLeave, rejectLeave } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [term, setTerm] = useState('');

  const therapistById = (id) => therapists.find((t) => t.id === id) || { id, name: 'Teacher' };

  const enriched = useMemo(() => {
    return (leaveRequests || []).map((l) => ({ ...l, th: therapistById(l.therapistId) }));
  }, [leaveRequests, therapists]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (term && !(l.th.name + (l.type || '') + (l.reason || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const exportHeaders = ['S.No', 'Teacher', 'From', 'To', 'Type', 'Reason', 'Status'];
  const exportRows = rows.map((l, i) => [i + 1, l.th.name, l.from, l.to, l.type, l.reason, l.status]);
  const onCsv = () => { exportExcel('blessings-leave-requests.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} leave requests to CSV`); };
  const onPdf = () => { if (!exportPdf('Leave Requests', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_l, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'teacher', label: 'Teacher', sortValue: (l) => l.th.name, render: (l) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={l.th.avatar || l.therapistId} name={l.th.name} role="teacher" size="xs" /><b>{l.th.name}</b></span> },
    { key: 'dates', label: 'Dates', render: (l) => `${formatDate(l.from)} – ${formatDate(l.to)}` },
    { key: 'type', label: 'Type', render: (l) => l.type },
    { key: 'reason', label: 'Reason', render: (l) => l.reason || '—' },
    { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (l) => (
      l.status === 'Pending' ? (
        <span className={p.tblActs}>
          <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => { approveLeave(l.id); toast(`Approved leave for ${l.th.name}`); }}><IconCheck size={14} />Approve</button>
          <button type="button" className={p.tblBtn} onClick={() => { rejectLeave(l.id); toast(`Rejected leave for ${l.th.name}`); }}><IconX size={14} />Reject</button>
        </span>
      ) : <span className={p.muted}>{l.status}</span>
    ) },
  ];

  const activeFilters = (statusFilter !== 'Pending' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader title="Leave Requests" desc="Approve or reject leave requests submitted by teachers." />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No leave requests"
        emptyText="Leave requests submitted from the Teacher App will appear here."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search teacher, type or reason…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['Pending', 'Approved', 'Rejected', 'All'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
