import { useMemo, useState } from 'react';
import { IconCalendarTime, IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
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

export const meta = { id: 'FD-16', title: 'Teachers', path: 'teachers', section: 'Management', states: ['default', 'loading', 'empty'] };

export default function FD16Teachers() {
  const go = useGo();
  const toast = useToast();
  const { therapists, students, timetables } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');

  const enriched = useMemo(() => {
    return therapists.map((t) => {
      const assignedStudents = students.filter((s) => s.status === 'Active' && (s.therapies || []).some((x) => x.th === t.id)).length;
      const weeklyHrs = students
        .filter((s) => s.status === 'Active')
        .reduce(
          (sum, s) => sum + (timetables[s.id] || []).reduce((dSum, d) => dSum + (d.sessions || []).filter((x) => x.therapist === t.id).reduce((xSum, x) => xSum + (x.hours || 0), 0), 0),
          0
        );
      return { ...t, assignedStudents, weeklyHrs: Math.round(weeklyHrs * 10) / 10, status: t.status || 'Active', room: t.room || 'Room 1' };
    });
  }, [therapists, students, timetables]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (term && !(t.name + (t.empCode || '') + t.speciality + (t.phone || '') + (t.qualification || '') + t.room).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const exportHeaders = ['Emp Code', 'Teacher', 'Designation', 'Speciality', 'Qualification', 'Joining Date', 'Phone', 'Room', 'Assigned Students', 'Weekly Hours', 'Status'];
  const exportRows = rows.map((t) => [t.empCode || t.id, t.name, t.designation || '—', t.speciality, t.qualification || '—', t.joiningDate || '—', t.phone || '—', t.room, t.assignedStudents, t.weeklyHrs, t.status]);
  const onCsv = () => { exportExcel('blessings-teachers.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} teachers to CSV`); };
  const onPdf = () => { if (!exportPdf('Teachers Master', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'name', label: 'Teacher', sortValue: (t) => t.name, render: (t) => (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Avatar id={t.avatar || t.id} name={t.name} role="teacher" size="xs" />
        <span><b>{t.name}</b> <span className={p.muted}>({t.empCode || t.id})</span></span>
      </span>
    ) },
    { key: 'speciality', label: 'Therapies / Speciality', render: (t) => (t.specialities?.length ? t.specialities.join(', ') : t.speciality) },
    { key: 'qualification', label: 'Qualification', render: (t) => t.qualification || '—' },
    { key: 'joiningDate', label: 'Joined', render: (t) => (t.joiningDate ? formatDate(t.joiningDate) : '—') },
    { key: 'phone', label: 'Phone', render: (t) => t.phone || '—' },
    { key: 'room', label: 'Room', render: (t) => t.room },
    { key: 'assignedStudents', label: 'Load', num: true, render: (t) => `${t.assignedStudents} kids · ${t.weeklyHrs}h` },
    { key: 'status', label: 'Status', render: (t) => <Badge>{t.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (t) => (
      <span className={p.tblActs} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={p.tblBtn} onClick={() => go(`teacher-edit/${t.id}`)}><IconEdit size={14} />Edit</button>
        <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`sessions/${t.id}`)}><IconCalendarTime size={14} />Calendar</button>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="Teachers"
        desc="Teachers master list, full employment profiles, assigned student load, and direct access to each teacher's calendar."
        actions={<Button size="sm" block={false} onClick={() => go('teacher-new')}><IconPlus size={18} />Add teacher</Button>}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(t) => go(`teacher-edit/${t.id}`)}
        empty="No teachers found"
        emptyText="Click Add teacher to capture a complete teacher employment profile."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search teacher, code, speciality or room…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Active', 'Probation', 'On leave', 'Inactive'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
    </>
  );
}
