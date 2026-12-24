// A-25 Session Calendar — 1:1 prototype TimeGrid + Segmented Week/List views wired to adminApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, SearchableSelect, Segmented, StateView } from '../../../shared/ui/index.js';
import PageHeader from '@shared/web/PageHeader';
import TimeGrid from '@shared/web/TimeGrid/TimeGrid';
import DataTable from '../../../shared/ui/DataTableCompat.jsx';
import { useGetStudentsQuery, useGetTherapistsQuery } from '../../students/api.js';
import { useGetTimetableQuery } from '../api.js';
import p from '@shared/web/page.module.css';

const WEEKDAYS = [
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
];
const WEEKDAY_MAP = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

const hhmmToMin = (hhmm) => {
  const [h, m] = String(hhmm || '10:00').slice(0, 5).split(':').map(Number);
  return (h || 10) * 60 + (m || 0);
};

export default function A25Timetable() {
  const navigate = useNavigate();
  const [view, setView] = useState('Week');
  const [therapistId, setTherapistId] = useState('');
  const [studentId, setStudentId] = useState('');

  const { data: thRes } = useGetTherapistsQuery();
  const { data: stRes } = useGetStudentsQuery({ status: 'active' });
  const { data, isLoading, isError, refetch } = useGetTimetableQuery({
    therapistId: therapistId || undefined,
    studentId: studentId || undefined,
  });

  const therapists = (thRes?.data || []).map((t) => ({ value: t.id, label: t.name }));
  const students = (stRes?.data || []).map((s) => ({
    value: s.id,
    label: `${s.name} (${s.admissionNo})`,
  }));
  const slots = useMemo(() => data?.data || [], [data]);

  const columns = useMemo(() => {
    return WEEKDAYS.map((w) => {
      const daySlots = slots.filter((x) => Number(x.weekday) === w.day);
      return {
        key: String(w.day),
        title: w.label,
        sub: `${daySlots.length} session${daySlots.length === 1 ? '' : 's'}`,
        events: daySlots.map((sl) => {
          const st = hhmmToMin(sl.startAt);
          const en = sl.endAt ? hhmmToMin(sl.endAt) : st + Math.round(Number(sl.hours || 1) * 60);
          return {
            id: sl.id,
            startMin: st,
            endMin: Math.max(st + 30, en),
            title: `${sl.studentName || 'Student'} · ${sl.therapyName || ''}`,
            sub: `${sl.therapistName || ''} · ${sl.room || 'Room'}`,
            tone: 'green',
            meta: sl,
          };
        }),
      };
    });
  }, [slots]);

  const listCols = [
    { key: 'weekday', label: 'Day', render: (r) => <Badge>{WEEKDAY_MAP[r.weekday] || r.weekday}</Badge> },
    {
      key: 'startAt',
      label: 'Time',
      render: (r) => <b>{String(r.startAt).slice(0, 5)} – {String(r.endAt || '').slice(0, 5)}</b>,
    },
    { key: 'studentName', label: 'Student', render: (r) => <b>{r.studentName}</b> },
    { key: 'therapyName', label: 'Therapy' },
    { key: 'therapistName', label: 'Teacher' },
    { key: 'room', label: 'Room' },
  ];

  return (
    <>
      <PageHeader
        title="Session Calendar"
        desc="Master weekly Mon–Sat timetable across all therapists, students, and rooms."
        actions={
          <div className={p.btnRow}>
            <div style={{ width: 180 }}>
              <SearchableSelect
                compact
                allLabel="All Teachers"
                options={therapists}
                value={therapistId}
                onChange={setTherapistId}
              />
            </div>
            <div style={{ width: 200 }}>
              <SearchableSelect
                compact
                allLabel="All Students"
                options={students}
                value={studentId}
                onChange={setStudentId}
              />
            </div>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'Week', label: 'Week' },
                { value: 'List', label: 'List' },
              ]}
            />
          </div>
        }
      />

      {isLoading ? (
        <StateView status="loading" />
      ) : isError ? (
        <StateView status="error" title="Unable to load timetable" onRetry={refetch} />
      ) : view === 'List' ? (
        <DataTable
          columns={listCols}
          rows={slots}
          exportName="blessings-admin-timetable"
          onRow={(r) => r.studentId && navigate(`/students/${r.studentId}`)}
        />
      ) : (
        <TimeGrid
          columns={columns}
          slotMinutes={60}
          onSlotClick={() => {}}
          onEventClick={(ev) => ev?.meta?.studentId && navigate(`/students/${ev.meta.studentId}`)}
        />
      )}
    </>
  );
}
