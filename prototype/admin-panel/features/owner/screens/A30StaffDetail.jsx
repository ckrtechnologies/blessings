import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconEdit } from '@tabler/icons-react';
import { Avatar, Badge, Button } from '@shared/ui';
import { formatDate, formatINR } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import Tabs from '@shared/web/Tabs';
import StaffFormModal from '../components/StaffFormModal';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-30', title: 'Staff & Teacher 360', path: 'staff-detail', section: 'Setup', navId: 'A-15', states: ['default'] };

export default function A30StaffDetail() {
  const { '*': id } = useParams();
  const go = useGo();
  const { therapists, staffMembers, students, specialities, timetables, attendanceLogs, staffLoginLogs, leaveRequests } = useProtoStore();
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);

  const person = useMemo(() => {
    const th = (therapists || []).find((t) => t.id === id);
    if (th) return { ...th, role: 'Teacher' };
    const st = (staffMembers || []).find((m) => m.id === id);
    if (st) return { ...st, role: st.role || 'Front Desk' };
    if (therapists?.[0]) return { ...therapists[0], role: 'Teacher' };
    if (staffMembers?.[0]) return { ...staffMembers[0], role: staffMembers[0].role || 'Front Desk' };
    return null;
  }, [id, therapists, staffMembers]);

  const therapyName = (tId) => (specialities.find((sp) => sp.id === tId) || {}).name || tId;

  if (!person) {
    return (
      <PageHeader
        crumbs={['Users & Teachers']}
        title="No staff or teachers added yet"
        desc="Create a Teacher or Front Desk profile to view their 360° record."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('staff')}><IconArrowLeft size={16} />Back</Button>}
      />
    );
  }

  const isTeacher = person.role === 'Teacher';
  const assignedStudents = isTeacher
    ? students.filter((st) => (st.therapies || []).some((x) => x.th === person.id))
    : [];

  const teacherSessions = isTeacher
    ? students.flatMap((st) => (timetables[st.id] || []).flatMap((dd) => (dd.sessions || []).filter((z) => z.therapist === person.id).map((z) => ({ ...z, studentName: st.name, studentId: st.id }))))
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.start || '').localeCompare(b.start || ''))
    : [];

  const personAttLogs = isTeacher
    ? attendanceLogs.filter((l) => l.therapistId === person.id)
    : staffLoginLogs.filter((l) => l.staffName === person.name || l.email === person.email);

  const personLeaves = leaveRequests.filter((l) => l.therapistId === person.id);

  const tabs = [
    { value: 'overview', label: 'Overview & Employment' },
    ...(isTeacher ? [{ value: 'students', label: `Assigned Students (${assignedStudents.length})` }] : []),
    ...(isTeacher ? [{ value: 'schedule', label: `Schedule (${teacherSessions.length})` }] : []),
    { value: 'attendance', label: `${isTeacher ? 'Session Attendance' : 'Shift Logs'} (${personAttLogs.length})` },
    { value: 'leaves', label: `Leaves (${personLeaves.length})` },
  ];

  return (
    <>
      <PageHeader
        crumbs={['Users & Teachers', person.name]}
        title={person.name}
        desc={`${person.role} · ${person.empCode || person.id} · ${person.designation || person.speciality || 'Staff'} · Joined ${person.joiningDate ? formatDate(person.joiningDate) : '—'}`}
        actions={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => go('staff')}><IconArrowLeft size={16} />Back to Users &amp; Teachers</Button>
            <Button size="sm" block={false} onClick={() => setEditOpen(true)}><IconEdit size={16} />Edit profile</Button>
          </>
        }
      />

      <StaffFormModal open={editOpen} onClose={() => setEditOpen(false)} initialPerson={person} />

      <Tabs value={tab} onChange={setTab} tabs={tabs} />

      {tab === 'overview' && (
        <div className={s.half}>
          <div className={s.panel}>
            <h3 className={s.pTitle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Avatar id={person.avatar || person.id} name={person.name} role={isTeacher ? 'teacher' : 'frontdesk'} size="md" ring />
                Personal &amp; Role
              </span>
              <Badge>{person.status || 'Active'}</Badge>
            </h3>
            <div className={s.kv}>Role<b><Badge>{person.role}</Badge></b></div>
            <div className={s.kv}>Employee Code<b>{person.empCode || person.id}</b></div>
            <div className={s.kv}>Mobile<b>{person.phone || '—'}</b></div>
            <div className={s.kv}>Email<b>{person.email || '—'}</b></div>
            <div className={s.kv}>Gender / DOB<b>{person.gender || '—'} · {person.dob ? formatDate(person.dob) : '—'}</b></div>
            <div className={s.kv}>Aadhaar (last 4) / PAN<b>{person.aadhaar || '—'} / {person.pan || '—'}</b></div>
            <div className={s.kv}>Address<b>{person.address || person.city || '—'}</b></div>
          </div>

          <div className={s.panel}>
            <h3 className={s.pTitle}>Employment, Qualifications &amp; Payroll</h3>
            <div className={s.kv}>Joining Date<b>{person.joiningDate ? formatDate(person.joiningDate) : '—'}</b></div>
            <div className={s.kv}>Employment Type<b>{person.employmentType || 'Full-time'}</b></div>
            {isTeacher && (
              <>
                <div className={s.kv}>Therapies / Specialities<b>{person.specialities?.length ? person.specialities.join(', ') : (person.speciality || '—')}</b></div>
                <div className={s.kv}>Default Room<b>{person.room || 'Room 1'}</b></div>
                <div className={s.kv}>Qualification<b>{person.qualification || '—'}</b></div>
                <div className={s.kv}>RCI Reg. No.<b>{person.rciNo || '—'}</b></div>
              </>
            )}
            <div className={s.kv}>Monthly Salary<b>{person.salary ? formatINR(Number(person.salary)) : '—'}</b></div>
            <div className={s.kv}>Bank &amp; IFSC<b>{person.bankName ? `${person.bankName} · ${person.accountNo || ''} (${person.ifsc || ''})` : '—'}</b></div>
            <div className={s.kv}>UPI ID<b>{person.upiId || '—'}</b></div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Assigned Students ({assignedStudents.length})</h3>
          {assignedStudents.length ? assignedStudents.map((st) => (
            <div key={st.id} className={s.kv} style={{ cursor: 'pointer' }} onClick={() => go(`student/${st.id}`)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Avatar id={st.avatar || st.id} name={st.name} size="xs" />
                <b>{st.name}</b> <span className={s.muted}>({st.adm})</span>
              </span>
              <span>{(st.therapies || []).filter((x) => x.th === person.id).map((x) => therapyName(x.t)).join(', ')}</span>
            </div>
          )) : <p className={s.muted}>No students assigned to this teacher yet.</p>}
        </div>
      )}

      {tab === 'schedule' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Booked Sessions ({teacherSessions.length})</h3>
          {teacherSessions.length ? teacherSessions.map((z, i) => (
            <div key={z.id || i} className={s.kv}>
              <span><b>{z.date ? formatDate(z.date) : z.day}</b> · {z.start} – {z.end} ({z.hours}h) · {z.studentName}</span>
              <b>{therapyName(z.therapy)} · {z.room}</b>
            </div>
          )) : <p className={s.muted}>No sessions booked on this teacher's calendar yet.</p>}
        </div>
      )}

      {tab === 'attendance' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>{isTeacher ? 'Marked Session Attendance' : 'Shift Login & Logout History'} ({personAttLogs.length})</h3>
          {personAttLogs.length ? personAttLogs.map((l) => (
            <div key={l.id} className={s.kv}>
              <span><b>{formatDate(l.date)}</b> · {isTeacher ? `${l.scheduledStart}–${l.scheduledEnd}` : `${l.loginAt} – ${l.logoutAt || 'Active'}`}</span>
              <Badge>{l.status}</Badge>
            </div>
          )) : <p className={s.muted}>No attendance / shift logs recorded yet.</p>}
        </div>
      )}

      {tab === 'leaves' && (
        <div className={s.panel}>
          <h3 className={s.pTitle}>Leave Requests ({personLeaves.length})</h3>
          {personLeaves.length ? personLeaves.map((l) => (
            <div key={l.id} className={s.kv}>
              <span><b>{formatDate(l.from)} – {formatDate(l.to)}</b> · {l.type} ({l.reason})</span>
              <Badge>{l.status}</Badge>
            </div>
          )) : <p className={s.muted}>No leave requests submitted.</p>}
        </div>
      )}
    </>
  );
}
