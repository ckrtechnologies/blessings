// FD-13 Teacher–Student Allocations — 1:1 prototype PageHeader + DataTable + SearchSelect wired to deskApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconCalendarTime, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge } from '@shared/ui';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetStudentsQuery, useGetTimetableQuery } from '../deskApi';
import p from '@shared/web/page.module.css';

export function FD13Allocations() {
  const navigate = useNavigate();
  const [therapistFilter, setTherapistFilter] = useState('');
  const [term, setTerm] = useState('');

  const { data: students = [], isLoading: loadingSt, error, refetch } = useGetStudentsQuery({});
  const { data: slots = [], isLoading: loadingSl } = useGetTimetableQuery({});

  const therapistOptions = useMemo(() => {
    const names = new Set();
    slots.forEach((s) => {
      if (s.therapistName) names.add(s.therapistName);
    });
    return [{ value: '', label: 'All teachers' }, ...Array.from(names).map((n) => ({ value: n, label: n }))];
  }, [slots]);

  const rows = useMemo(() => {
    const byStudent = new Map();
    for (const s of slots) {
      if (!s.studentId) continue;
      if (!byStudent.has(s.studentId)) byStudent.set(s.studentId, []);
      byStudent.get(s.studentId).push(s);
    }

    return students
      .map((st) => {
        const stSlots = byStudent.get(st.id) || [];
        const teachers = Array.from(new Set(stSlots.map((x) => x.therapistName).filter(Boolean)));
        const therapies = Array.from(new Set(stSlots.map((x) => x.therapyName).filter(Boolean)));
        const rooms = Array.from(new Set(stSlots.map((x) => x.room).filter(Boolean)));
        return {
          ...st,
          teachersText: teachers.join(', ') || 'Unassigned',
          therapiesText: therapies.join(', ') || '—',
          roomsText: rooms.join(', ') || '—',
          slotCount: stSlots.length,
        };
      })
      .filter((r) => {
        if (therapistFilter && !r.teachersText.includes(therapistFilter)) return false;
        const hay = `${r.fullName} ${r.admissionNo || ''} ${r.teachersText} ${r.therapiesText}`.toLowerCase();
        return !term || hay.includes(term.toLowerCase());
      });
  }, [students, slots, therapistFilter, term]);

  const cols = [
    {
      key: 'fullName',
      label: 'Student',
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar id={r.id} name={r.fullName} size="xs" />
          <span>
            <b>{r.fullName}</b> <span className={p.muted}>· {r.admissionNo || 'Active'}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'teachersText',
      label: 'Assigned Teachers',
      render: (r) =>
        r.teachersText === 'Unassigned' ? <Badge tone="amber">Unassigned</Badge> : <b>{r.teachersText}</b>,
    },
    { key: 'therapiesText', label: 'Therapies', render: (r) => r.therapiesText },
    { key: 'roomsText', label: 'Rooms', render: (r) => r.roomsText },
    { key: 'slotCount', label: 'Slots/Wk', render: (r) => <Badge>{r.slotCount}</Badge> },
    {
      key: 'act',
      label: 'Schedule',
      num: true,
      sort: false,
      render: (r) => (
        <button
          type="button"
          className={[p.tblBtn, p.tblBtnSec].join(' ')}
          onClick={(ev) => {
            ev.stopPropagation();
            navigate('/sessions');
          }}
        >
          <IconCalendarTime size={14} /> Sessions
        </button>
      ),
    },
  ];

  const activeFilters = (therapistFilter ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Teacher–Student Allocation"
        desc="Assigned therapists, therapies, and weekly slot counts per student."
      />
      <DataTable
        q={{ status: loadingSt || loadingSl ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        onRow={(r) => navigate(`/students/${r.id}`)}
        empty="No allocations found"
        activeFilterCount={activeFilters}
        onExportCsv={() =>
          exportExcel(
            'blessings-fd-allocations.csv',
            ['Adm No', 'Student', 'Teachers', 'Therapies', 'Rooms', 'Slots'],
            rows.map((r) => [r.admissionNo || '', r.fullName, r.teachersText, r.therapiesText, r.roomsText, r.slotCount])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'Teacher-Student Allocations',
            ['Adm No', 'Student', 'Teachers', 'Therapies', 'Rooms', 'Slots'],
            rows.map((r) => [r.admissionNo || '', r.fullName, r.teachersText, r.therapiesText, r.roomsText, r.slotCount])
          )
        }
        toolbar={
          <>
            <label className={p.search}>
              <IconSearch size={18} />
              <input
                placeholder="Search student or teacher…"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <div style={{ width: 200 }}>
              <SearchSelect
                compact
                value={therapistFilter}
                onChange={setTherapistFilter}
                options={therapistOptions}
              />
            </div>
          </>
        }
      />
    </>
  );
}

export default FD13Allocations;
