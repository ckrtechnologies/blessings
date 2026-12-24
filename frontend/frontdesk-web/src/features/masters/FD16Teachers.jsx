// FD-16 Teachers — 1:1 prototype PageHeader + DataTable + SearchSelect wired to deskApi
import { useMemo, useState } from 'react';
import { IconCalendarTime, IconSearch } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Badge } from '@shared/ui';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetTimetableQuery } from '../deskApi';
import p from '@shared/web/page.module.css';

export function FD16Teachers() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const { data: slots = [], isLoading, error, refetch } = useGetTimetableQuery({});

  const teachers = useMemo(() => {
    const byId = new Map();
    for (const slot of slots) {
      const key = slot.therapistId || slot.therapistName;
      if (!key) continue;
      if (!byId.has(key)) {
        byId.set(key, {
          id: key,
          name: slot.therapistName || 'Teacher',
          specialities: new Set(),
          rooms: new Set(),
          students: new Set(),
          weeklyHours: 0,
        });
      }
      const entry = byId.get(key);
      if (slot.therapyName) entry.specialities.add(slot.therapyName);
      if (slot.room) entry.rooms.add(slot.room);
      if (slot.studentId) entry.students.add(slot.studentId);
      entry.weeklyHours += Number(slot.hours || 1);
    }
    return Array.from(byId.values()).map((t) => ({
      id: t.id,
      name: t.name,
      specialities: Array.from(t.specialities).join(', ') || '—',
      rooms: Array.from(t.rooms).join(', ') || '—',
      studentCount: t.students.size,
      weeklyHours: Math.round(t.weeklyHours * 10) / 10,
    }));
  }, [slots]);

  const roomOptions = useMemo(() => {
    const unique = new Set();
    slots.forEach((s) => {
      if (s.room) unique.add(s.room);
    });
    return [{ value: '', label: 'All rooms' }, ...Array.from(unique).map((r) => ({ value: r, label: r }))];
  }, [slots]);

  const rows = useMemo(() => {
    return teachers.filter((t) => {
      if (roomFilter && !t.rooms.includes(roomFilter)) return false;
      const hay = `${t.name} ${t.specialities} ${t.rooms}`.toLowerCase();
      return !term || hay.includes(term.toLowerCase());
    });
  }, [teachers, roomFilter, term]);

  const cols = [
    {
      key: 'name',
      label: 'Teacher',
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar id={r.id} name={r.name} size="xs" />
          <b>{r.name}</b>
        </span>
      ),
    },
    { key: 'specialities', label: 'Speciality', render: (r) => r.specialities },
    { key: 'rooms', label: 'Room', render: (r) => r.rooms },
    { key: 'studentCount', label: 'Students', render: (r) => <Badge>{r.studentCount}</Badge> },
    { key: 'weeklyHours', label: 'Weekly Hrs', render: (r) => <b>{r.weeklyHours} hrs</b> },
    {
      key: 'act',
      label: 'Schedule',
      num: true,
      sort: false,
      render: () => (
        <button type="button" className={[p.tblBtn, p.tblBtnSec].join(' ')} onClick={() => navigate('/sessions')}>
          <IconCalendarTime size={14} /> Timetable
        </button>
      ),
    },
  ];

  const activeFilters = (roomFilter ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Teachers"
        desc="Active therapists, rooms, assigned students, and weekly booked hours."
      />
      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        empty="No active therapist allocations found"
        activeFilterCount={activeFilters}
        onExportCsv={() =>
          exportExcel(
            'blessings-fd-teachers.csv',
            ['Teacher', 'Speciality', 'Rooms', 'Students', 'Weekly Hrs'],
            rows.map((r) => [r.name, r.specialities, r.rooms, r.studentCount, r.weeklyHours])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'Teachers',
            ['Teacher', 'Speciality', 'Rooms', 'Students', 'Weekly Hrs'],
            rows.map((r) => [r.name, r.specialities, r.rooms, r.studentCount, r.weeklyHours])
          )
        }
        toolbar={
          <>
            <label className={p.search}>
              <IconSearch size={18} />
              <input placeholder="Search teacher or speciality…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            <div style={{ width: 180 }}>
              <SearchSelect compact value={roomFilter} onChange={setRoomFilter} options={roomOptions} />
            </div>
          </>
        }
      />
    </>
  );
}

export default FD16Teachers;
