import { useMemo, useState } from 'react';
import { IconClipboardText, IconEye, IconHistory, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-03', title: 'Enquiries', path: 'enquiries', section: 'Students', states: ['default', 'loading', 'empty', 'error'] };
const stageOf = (e) => e.stage || (e.status === 'Converted' ? 'Won' : e.status === 'Not interested' ? 'Lost' : 'Working');

export default function A03Enquiries() {
  const go = useGo();
  const toast = useToast();
  const { enquiries, appointments, intakeStatus } = useProtoStore();
  const [stageFilter, setStageFilter] = useState('Working');
  const [term, setTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const q = useMockQuery(() => enquiries, [enquiries]);
  const rows = useMemo(() => {
    return (q.data || []).filter((e) => {
      if (stageFilter !== 'All' && stageOf(e) !== stageFilter) return false;
      if (term && !(e.child + e.parent + e.phone + e.id).toLowerCase().includes(term.toLowerCase())) return false;
      const dVal = e.date || '';
      if (fromDate && (!dVal || dVal < fromDate)) return false;
      if (toDate && (!dVal || dVal > toDate)) return false;
      return true;
    });
  }, [q.data, stageFilter, term, fromDate, toDate]);

  const exportHeaders = ['S.No', 'ID', 'Child', 'Age', 'Concern', 'Parent', 'Phone', 'Source', 'Date', 'Stage', 'Interactions', 'Questionnaire'];
  const exportRows = rows.map((e, i) => [i + 1, e.id, e.child, e.age, e.concern, e.parent, e.phone, e.source, e.date || '', stageOf(e), (e.interactions || []).length, intakeStatus[e.id] || 'Not started']);
  const onCsv = () => { exportExcel('blessings-admin-enquiries.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} enquiries to CSV`); };
  const onPdf = () => { if (!exportPdf('Enquiries', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_e, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'child', label: 'Child', sortValue: (e) => e.child, render: (e) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={e.avatar || e.id} name={e.child} size="xs" /><span><b>{e.child}</b> <span className={p.muted}>({e.age}y · {e.concern})</span></span></span> },
    { key: 'parent', label: 'Parent', sortValue: (e) => e.parent, render: (e) => <span>{e.parent} <span className={p.muted}>· {e.phone}</span></span> },
    { key: 'source', label: 'Source', render: (e) => e.source || 'Walk-in' },
    { key: 'date', label: 'Date', render: (e) => (e.date ? formatDate(e.date) : '—') },
    { key: 'stage', label: 'Stage', render: (e) => <Badge>{stageOf(e)}</Badge> },
    { key: 'opd', label: 'OPD', sort: false, render: (e) => {
      const ap = appointments.find((a) => a.e?.id === e.id || (a.e?.child === e.child && a.e?.phone === e.phone));
      return ap ? <Badge>{ap.status}</Badge> : <span className={p.muted}>—</span>;
    } },
    { key: 'intake', label: 'Intake', sort: false, render: (e) => <button type="button" className={p.linkBtn} onClick={(ev) => { ev.stopPropagation(); go(`intake/${e.id}`); }}><IconClipboardText size={15} /><Badge>{intakeStatus[e.id] || 'Not started'}</Badge></button> },
    { key: 'act', label: 'View', num: true, sort: false, render: (e) => (
      <span className={p.tblActs} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={p.tblBtn} onClick={() => go(`enquiry/${e.id}`)}><IconHistory size={14} />{(e.interactions || []).length}</button>
        <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`enquiry/${e.id}`)}><IconEye size={14} />Details</button>
      </span>
    ) },
  ];

  const activeFilters = (stageFilter !== 'Working' ? 1 : 0) + (term ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Enquiries"
        desc="Oversee enquiry pipeline, OPD bookings, intake questionnaires, and full interaction timelines logged by Front Desk."
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(e) => go(`enquiry/${e.id}`)}
        empty="No enquiries yet"
        emptyText="Enquiries logged by Front Desk will appear here for tracking."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search child, parent or phone…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <input className={p.select} type="date" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className={p.select} type="date" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          {(fromDate || toDate) && <Button size="sm" block={false} variant="ghost" onClick={() => { setFromDate(''); setToDate(''); }}>Clear</Button>}
          {['Working', 'Won', 'Lost', 'All'].map((x) => <Chip key={x} active={stageFilter === x} onClick={() => setStageFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
