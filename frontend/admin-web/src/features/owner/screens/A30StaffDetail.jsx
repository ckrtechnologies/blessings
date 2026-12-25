import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft } from '@tabler/icons-react';
import { Avatar, Badge, Button, StateView } from '@shared/ui';
import { formatDate, formatINR } from '@shared/utils/format';
import DataTable from '@shared/web/DataTable';
import PageHeader from '@shared/web/PageHeader';
import Tabs from '@shared/web/Tabs';
import {
  useGetLeaveRequestsQuery,
  useGetStudentsQuery,
  useGetTimetableQuery,
  useGetUsersQuery,
} from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-30', title: 'Staff & Teacher 360', path: 'staff-360', section: 'Setup', navId: 'A-31', states: ['default'] };

export default function A30StaffDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const [tab, setTab] = useState('overview');

  const usersQ = useGetUsersQuery();
  const stQ = useGetStudentsQuery();
  const ttQ = useGetTimetableQuery({ therapistId: id, from: '2020-01-01', to: '2099-12-31' }, { skip: !id });
  const leaveQ = useGetLeaveRequestsQuery();

  const users = Array.isArray(usersQ.data) ? usersQ.data : usersQ.data?.items || [];
  const u = users.find((x) => x.id === id) || null;
  const metaInfo = u?.employmentMeta || {};

  const assignedStudents = useMemo(() => {
    const students = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
    return students.filter((st) => (st.enrolments || []).some((e) => e.therapistId === id));
  }, [stQ.data, id]);

  const ttRows = useMemo(() => (Array.isArray(ttQ.data) ? ttQ.data : ttQ.data?.items || []), [ttQ.data]);
  const leaveRows = useMemo(() => {
    const list = Array.isArray(leaveQ.data) ? leaveQ.data : leaveQ.data?.items || [];
    return list.filter((l) => l.userId === id);
  }, [leaveQ.data, id]);

  return (
    <StateView q={usersQ} rows={5}>
      {() =>
        !u ? (
          <div className={s.panel}>
            <p className={s.muted}>Staff record not found.</p>
            <Button size="sm" block={false} onClick={() => go('teachers')}>Back</Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
            <PageHeader
              root="Admin"
              crumbs={['Staff', u.name]}
              leading={<Avatar id={u.avatarUrl || u.id} name={u.name} size="xl" ring />}
              desc={`${String(u.role).replace(/_/g, ' ')} · ${u.empCode || 'No code'} · ${u.speciality || 'General'}`}
              actions={
                <Button size="sm" block={false} variant="outline" onClick={() => go(u.role === 'therapist' ? 'teachers' : 'staff')}>
                  <IconArrowLeft size={15} />Back
                </Button>
              }
            />

            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'overview', label: 'Overview & Payroll' },
                { value: 'students', label: `Assigned Students (${assignedStudents.length})` },
                { value: 'schedule', label: `Schedule (${ttRows.length})` },
                { value: 'leaves', label: `Leaves (${leaveRows.length})` },
              ]}
            />

            {tab === 'overview' && (
              <div className={s.half}>
                <div className={s.panel}>
                  <h3 className={s.pTitle}><span>Profile</span><Badge tone={u.status === 'active' ? 'success' : 'neutral'}>{u.status}</Badge></h3>
                  <div className={s.kv}>Mobile<b>{u.mobile}</b></div>
                  <div className={s.kv}>Email<b>{u.email || '—'}</b></div>
                  <div className={s.kv}>Speciality<b>{u.speciality || '—'}</b></div>
                  <div className={s.kv}>Shift<b>{u.shift || '—'}</b></div>
                  <div className={s.kv}>Experience<b>{metaInfo.experienceYears != null ? `${metaInfo.experienceYears} yrs` : '—'}</b></div>
                </div>
                <div className={s.panel}>
                  <h3 className={s.pTitle}>Payroll &amp; Bank (Admin Only)</h3>
                  <div className={s.kv}>Monthly Salary<b>{metaInfo.salary != null ? formatINR(metaInfo.salary) : '—'}</b></div>
                  <div className={s.kv}>PAN<b>{metaInfo.pan || '—'}</b></div>
                  <div className={s.kv}>Bank Account<b>{metaInfo.bankAccount || '—'}</b></div>
                  <div className={s.kv}>IFSC<b>{metaInfo.ifsc || '—'}</b></div>
                </div>
              </div>
            )}

            {tab === 'students' && (
              <DataTable
                q={stQ}
                rows={assignedStudents}
                title={`Assigned Students (${assignedStudents.length})`}
                onRow={(st) => go(`student/${st.id}`)}
                columns={[
                  { key: 'admissionNo', label: 'Adm No', render: (st) => <b>{st.admissionNo}</b> },
                  { key: 'name', label: 'Student', render: (st) => <b>{st.name}</b> },
                  { key: 'hoursPerDay', label: 'Plan', render: (st) => `${st.hoursPerDay} hrs/day` },
                  { key: 'status', label: 'Status', render: (st) => <Badge>{st.status}</Badge> },
                ]}
              />
            )}

            {tab === 'schedule' && (
              <DataTable
                q={ttQ}
                rows={ttRows}
                title={`Schedule (${ttRows.length})`}
                columns={[
                  { key: 'sessionDate', label: 'Date', render: (r) => formatDate(String(r.sessionDate || r.date || '').slice(0, 10)) },
                  { key: 'startAt', label: 'Time', render: (r) => `${String(r.startAt || '').slice(0, 5)} – ${String(r.endAt || '').slice(0, 5)}` },
                  { key: 'studentName', label: 'Student', render: (r) => <b>{r.studentName || '—'}</b> },
                  { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
                  { key: 'roomName', label: 'Room', render: (r) => r.roomName || r.room || '—' },
                ]}
              />
            )}

            {tab === 'leaves' && (
              <DataTable
                q={leaveQ}
                rows={leaveRows}
                title={`Leave History (${leaveRows.length})`}
                columns={[
                  { key: 'code', label: 'Code', render: (l) => <b>{l.code}</b> },
                  { key: 'fromDate', label: 'From', render: (l) => formatDate(String(l.fromDate || '').slice(0, 10)) },
                  { key: 'toDate', label: 'To', render: (l) => formatDate(String(l.toDate || '').slice(0, 10)) },
                  { key: 'reason', label: 'Reason', render: (l) => l.reason || '—' },
                  { key: 'status', label: 'Status', render: (l) => <Badge>{l.status}</Badge> },
                ]}
              />
            )}
          </div>
        )
      }
    </StateView>
  );
}
