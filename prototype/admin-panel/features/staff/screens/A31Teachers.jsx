import { useMemo, useState } from 'react';
import { IconCalendarTime, IconEdit, IconEye, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import StaffFormModal from '../../owner/components/StaffFormModal';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-31', title: 'Teachers', path: 'teachers', section: 'Staff', states: ['default', 'loading', 'empty'] };

export default function A31Teachers() {
  const go = useGo();
  const toast = useToast();
  const { therapists, students, timetables } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [editTeacher, setEditTeacher] = useState(null);

  const enriched = useMemo(() => {
    return (therapists || []).map((t) => {
      const assignedStudents = students.filter((s) => s.status === 'Active' && (s.therapies || []).some((x) => x.th === t.id)).length;
      const weeklyHrs = students
        .filter((s) => s.status === 'Active')
        .reduce(
          (sum, s) => sum + (timetables[s.id] || []).reduce((dSum, dd) => dSum + (dd.sessions || []).filter((x) => x.therapist === t.id).reduce((xSum, x) => xSum + (x.hours || 0), 0), 0),
          0
        );
      return { ...t, assignedStudents, weeklyHrs: Math.round(weeklyHrs * 10) / 10, status: t.status || 'Active', room: t.room || 'Room 1' };
    });
  }, [therapists, students, timetables]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (term && !(t.name + (t.empCode || '') + (t.speciality || '') + (t.phone || '') + (t.qualification || '') + t.room).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const exportHeaders = ['S.No', 'Emp Code', 'Teacher', 'Therapies / Speciality', 'Qualification', 'Joined', 'Phone', 'Room', 'Assigned Students', 'Booked Hours', 'Status'];
  const exportRows = rows.map((t, i) => [
    i + 1,
    t.empCode || t.id,
    t.name,
    t.specialities?.length ? t.specialities.join(', ') : t.speciality,
    t.qualification || '—',
    t.joiningDate || '—',
    t.phone || '—',
    t.room,
    t.assignedStudents,
    t.weeklyHrs,
    t.status,
  ]);
  const onCsv = () => { exportExcel('blessings-admin-teachers-master.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} teachers to CSV`); };
  const onPdf = () => { if (!exportPdf('Teachers Master', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_t, i) => <span className={p.muted}>{i + 1}</span> },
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
        <button type="button" className={p.tblBtn} onClick={() => setEditTeacher({ ...t, role: 'Teacher' })}><IconEdit size={14} />Edit</button>
        <button type="button" className={p.tblBtn} onClick={() => go(`staff-detail/${t.id}`)}><IconEye size={14} />360</button>
        <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`timetable/${t.id}`)}><IconCalendarTime size={14} />Calendar</button>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="Teachers Master"
        desc="All therapists & special educators, assigned student load, Teacher 360, and individual session calendars."
        actions={<Button size="sm" block={false} onClick={() => go('staff')}><IconPlus size={18} />Manage / Add Teacher</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(t) => go(`staff-detail/${t.id}`)}
        empty="No teachers found"
        emptyText="Create teachers in Users & Teachers or Front Desk Management → Teachers."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search teacher, code, speciality or room…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Active', 'Probation', 'On leave', 'Inactive'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />
      <StaffFormModal open={!!editTeacher} onClose={() => setEditTeacher(null)} initialPerson={editTeacher} defaultRole="Teacher" />
    </>
  );
}
