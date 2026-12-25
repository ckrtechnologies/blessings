import { useMemo, useState } from 'react';
import { IconEye, IconSearch } from '@tabler/icons-react';
import { Badge, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-24', title: 'Guest Users', path: 'guests', section: 'Students', states: ['default', 'loading', 'empty'] };

export default function FD24GuestUsers() {
  const go = useGo();
  const toast = useToast();
  const { guestUsers, enquiries, appointments, students } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');

  const enriched = useMemo(() => {
    return (guestUsers || []).map((g) => {
      const digits = (g.phone || '').replace(/\D/g, '').slice(-10);
      const guestEnqs = (enquiries || []).filter((e) => (e.phone || '').replace(/\D/g, '').slice(-10) === digits);
      const guestSt = (students || []).find((s) => (s.phone || '').replace(/\D/g, '').slice(-10) === digits) || null;
      const opdCount = (appointments || []).filter((a) => guestEnqs.some((e) => e.id === a.enquiry)).length;
      const status = guestSt ? 'Admitted' : guestEnqs.length ? 'Enquired' : 'Browsing';
      return {
        ...g,
        enquiriesCount: guestEnqs.length,
        latestEnq: guestEnqs[0] || null,
        student: guestSt,
        opdCount,
        status,
      };
    });
  }, [guestUsers, enquiries, appointments, students]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((g) => {
      if (statusFilter !== 'All' && g.status !== statusFilter) return false;
      if (term && !(g.name + (g.phone || '') + g.id + (g.latestEnq?.child || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const exportHeaders = ['S.No', 'Guest ID', 'Name', 'Mobile', 'Signed Up', 'Enquiries', 'OPD Booked', 'Status'];
  const exportRows = rows.map((g, i) => [i + 1, g.id, g.name, g.phone, g.joinedDate ? formatDate(g.joinedDate) : '—', g.enquiriesCount, g.opdCount, g.status]);
  const onCsv = () => { exportExcel('blessings-guest-users.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} guest users to CSV`); };
  const onPdf = () => { if (!exportPdf('Guest Users Master', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_g, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Guest Name', sortValue: (g) => g.name, render: (g) => <span><b>{g.name}</b>{g.code ? <span className={p.muted}> ({g.code})</span> : null}</span> },
    { key: 'phone', label: 'Mobile', render: (g) => g.phone || '—' },
    { key: 'joinedDate', label: 'Signed Up', render: (g) => (g.joinedDate ? formatDate(g.joinedDate) : '—') },
    { key: 'enquiriesCount', label: 'Enquiries', num: true, render: (g) => (g.latestEnq ? `${g.enquiriesCount} (${g.latestEnq.child})` : '0') },
    { key: 'opdCount', label: 'OPD Booked', num: true, render: (g) => g.opdCount },
    { key: 'status', label: 'Status', render: (g) => <Badge tone={g.status === 'Admitted' ? 'success' : g.status === 'Enquired' ? 'info' : undefined}>{g.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (g) => (
      <span className={p.tblActs}>
        {g.student ? (
          <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`student/${g.student.id}`)}><IconEye size={14} />Student 360</button>
        ) : g.latestEnq ? (
          <button type="button" className={p.tblBtn} onClick={() => go(`enquiry/${g.latestEnq.id}`)}><IconEye size={14} />Enquiry</button>
        ) : (
          <button type="button" className={p.tblBtn} onClick={() => go('enquiries')}>Enquiries</button>
        )}
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader title="Guest Users" desc="Parents who signed up as guests in the Parent App to browse Learn videos or submit enquiries." />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No guest users yet"
        emptyText="Guest sign-ups from the Parent App appear here automatically."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={
          <>
            <label className={p.search}><IconSearch size={18} /><input placeholder="Search guest name, mobile or child…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
            {['All', 'Browsing', 'Enquired', 'Admitted'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
          </>
        }
      />
    </>
  );
}
